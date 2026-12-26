/**
 * Sky with Rayleigh scattering, shaped by the day's weather. A clean copy of it is baked into a small cube that
 * colours the haze and the sea's reflections, and into the image-based light for the jet.
 */

import {
  Color,
  CubeCamera,
  DirectionalLight,
  type DepthTexture,
  HalfFloatType,
  LinearMipmapLinearFilter,
  NoToneMapping,
  PMREMGenerator,
  Scene,
  Vector2,
  Vector3,
  WebGLCubeRenderTarget,
  type IUniform,
  type WebGLRenderer,
} from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { AIR_GLSL, OVERCAST_GLSL } from "./land-shader.ts";
import type { Weather } from "./weather.ts";

export type TimeOfDay = "morning" | "sunset";

// Azimuth is degrees clockwise from north. The morning is about 8:30 in November: the sun is low enough over the
// hills to throw long shadows, which is what makes slopes and houses stand out.
const MOODS = {
  morning: { elevation: 25, azimuth: 121, rayleigh: 1.1, turbidity: 1.6, mie: 0.003, sun: 0xfff0dc, strength: 4.2, exposure: 1.02, pale: 0.42 },
  sunset: { elevation: 7, azimuth: 252, rayleigh: 2.2, turbidity: 4, mie: 0.005, sun: 0xffa45c, strength: 3.4, exposure: 1.2, pale: 0.04 },
};

/** Haze per metre at sea level: the thicker of the reported visibility and what today's PM2.5 alone would cause. */
export function hazePerMetre(weather: Pick<Weather, "visibility" | "pm25">): number {
  // Visibility is the distance where 5% of the contrast is left; fine dust scatters about 4 m² of light per gram.
  // Halved, so a hazy day still looks hazy but leaves enough coast in sight to fly by.
  return Math.max(3 / weather.visibility, weather.pm25 * 4e-6) / 2;
}

export interface FlightSky {
  /** Shared by every shader that needs light and haze. */
  air: Record<string, IUniform>;
  exposure: number;
  /** Colour and strength of the light shafts round the sun. */
  shafts: Color;
  set(time: TimeOfDay, weather: Weather): void;
  update(elapsed: number, dt: number, camera: Vector3, jet: Vector3): void;
  dispose(): void;
}

export function createSky(renderer: WebGLRenderer, scene: Scene): FlightSky {
  const dome = new Sky();
  const clean = new Sky();
  for (const sky of [dome, clean]) sky.scale.setScalar(100_000);
  dome.frustumCulled = false;
  dome.renderOrder = 5; // after the land, so hidden sky costs nothing

  const cube = new WebGLCubeRenderTarget(128, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
  const cubeCamera = new CubeCamera(1, 200_000, cube);
  const bakeScene = new Scene().add(clean);
  const pmrem = new PMREMGenerator(renderer);
  let light: ReturnType<PMREMGenerator["fromCubemap"]> | null = null;

  const sun = new DirectionalLight(0xffffff, 1);
  // Only the jet is in this picture. It falls on the jet itself and, through uJetShade, on the ground.
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.03;
  sun.shadow.bias = -0.001;
  Object.assign(sun.shadow.camera, { left: -8.5, right: 8.5, top: 8.5, bottom: -8.5, near: 5, far: 40 });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(dome, sun, sun.target);

  const wind = new Vector2();
  const air = {
    uSky: { value: cube.texture },
    uSunDir: { value: new Vector3() },
    uSunColor: { value: new Color() },
    uTime: { value: 0 },
    uDrift: { value: new Vector2() },
    uHaze: { value: 7.5e-5 },
    uDust: { value: new Vector3(1, 1, 1) },
    uCloud: { value: 0.2 },
    uPale: { value: 0 }, // how much sea mist whitens the blue
    uWaves10: { value: 1 },
    uJetShade: { value: null as DepthTexture | null },
    uJetShadeFrom: { value: sun.shadow.matrix },
  };

  // The baked copy greys over with cloud too, so the sea and the jet reflect the sky that is really there.
  clean.material.uniforms.uCloud = air.uCloud;
  clean.material.uniforms.uPale = air.uPale;
  const earth = (clean.material.uniforms.uEarth = { value: new Color(0, 0, 0) });
  clean.material.fragmentShader = clean.material.fragmentShader
    .replace("void main() {", `uniform float uCloud, uPale;\nuniform vec3 uEarth;\n${OVERCAST_GLSL}\nvoid main() {`)
    .replace("gl_FragColor = vec4( texColor, 1.0 );", "gl_FragColor = vec4( overcast( texColor ), 1.0 ); if ( uEarth.r > 0.0 ) gl_FragColor.rgb = mix( uEarth, mix( gl_FragColor.rgb, vec3( dot( gl_FragColor.rgb, vec3( 0.25, 0.6, 0.15 ) ) ), 0.45 ), smoothstep( -0.06, 0.02, direction.y ) );");

  Object.assign(dome.material.uniforms, air);
  dome.material.vertexShader = dome.material.vertexShader.replace(
    "gl_Position.z = gl_Position.w;",
    `#ifdef USE_REVERSED_DEPTH_BUFFER
      gl_Position.z = 0.0;
    #else
      gl_Position.z = gl_Position.w;
    #endif
    `,
  );
  dome.material.fragmentShader = dome.material.fragmentShader
    // The stock clouds come out lilac; pull them to a warm white.
    .replace("texColor = mix( texColor, cloudAerial, alpha );", "texColor = mix( texColor, mix( cloudAerial, vec3( 1.03, 1.0, 0.97 ) * dot( cloudAerial, vec3( 0.34 ) ), 0.75 ), alpha );")
    .replace("void main() {", `${AIR_GLSL}\nvoid main() {`)
    .replace(
      "gl_FragColor = vec4( texColor, 1.0 );",
      `vec3 look = normalize( vWorldPosition - cameraPosition );
      float clear = exp( -1.1 * uHaze * HAZE_HEIGHT * exp( -max( cameraPosition.y, 0.0 ) / HAZE_HEIGHT ) / max( look.y + 0.02, 0.02 ) );
      gl_FragColor = vec4( mix( hazeAt( look ), overcast( texColor * SKY_LIGHT ), clear ), 1.0 );`,
    );

  const result: FlightSky = {
    air,
    exposure: 1,
    shafts: new Color(),
    set(time, weather) {
      const mood = MOODS[time];
      const el = (mood.elevation * Math.PI) / 180;
      const az = (mood.azimuth * Math.PI) / 180;
      air.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
      air.uSunColor.value.set(mood.sun).multiplyScalar(mood.strength);
      air.uCloud.value = weather.cloud;
      air.uPale.value = mood.pale;
      air.uHaze.value = hazePerMetre(weather);
      const dusty = Math.min(1, weather.pm25 / 120);
      air.uDust.value.set(1 + dusty * 0.06, 1, 1 - dusty * 0.2);
      air.uWaves10.value = 0.45 + Math.min(2, weather.wind / 9);
      const to = ((weather.windFrom + 180) * Math.PI) / 180;
      wind.set(Math.sin(to), -Math.cos(to)).multiplyScalar(weather.wind);
      result.exposure = mood.exposure;
      // Dusty or misty air shows its light; a covered sun sends none.
      result.shafts.set(mood.sun).multiplyScalar(mood.strength * 0.13 * (1 - weather.cloud ** 2) * Math.min(1.8, 0.7 + air.uHaze.value * 6000));

      sun.color.set(mood.sun);
      sun.intensity = mood.strength * (1 - 0.75 * weather.cloud ** 2);
      scene.environmentIntensity = 0.42 - 0.12 * weather.cloud;

      for (const { material } of [dome, clean]) {
        const u = material.uniforms;
        u.sunPosition.value.copy(air.uSunDir.value);
        u.rayleigh.value = mood.rayleigh;
        u.turbidity.value = mood.turbidity;
        u.mieCoefficient.value = mood.mie;
        u.mieDirectionalG.value = 0.78;
        u.cloudElevation.value = 0.42;
        u.cloudDensity.value = 0.35 + weather.cloud * 0.5;
        u.cloudCoverage.value = material === dome.material ? 0.12 + weather.cloud * 0.75 : 0;
        u.showSunDisc.value = material === dome.material && weather.cloud < 0.8 ? 1 : 0;
      }

      const tone = renderer.toneMapping;
      renderer.toneMapping = NoToneMapping;
      // The jet is lit by a second copy: a greyer sky above, sunlit red earth below.
      earth.value.setRGB(0.2, 0.135, 0.09).multiply(air.uSunColor.value).multiplyScalar((air.uSunDir.value.y * 0.6 * (1 - 0.7 * weather.cloud ** 2)) / 0.42);
      cubeCamera.update(renderer, bakeScene);
      const next = pmrem.fromCubemap(cube.texture);
      earth.value.setRGB(0, 0, 0);
      cubeCamera.update(renderer, bakeScene);
      renderer.toneMapping = tone;
      light?.dispose();
      light = next;
      scene.environment = next.texture;
    },
    update(elapsed, dt, camera, jet) {
      sun.target.position.copy(jet);
      sun.position.copy(air.uSunDir.value).multiplyScalar(20).add(jet);
      air.uJetShade.value = sun.shadow.map?.depthTexture ?? null;
      dome.position.copy(camera);
      dome.material.uniforms.time.value = elapsed;
      air.uTime.value = elapsed;
      air.uDrift.value.addScaledVector(wind, dt);
    },
    dispose() {
      light?.dispose();
      cube.dispose();
      pmrem.dispose();
      for (const sky of [dome, clean]) {
        sky.geometry.dispose();
        sky.material.dispose();
      }
    },
  };
  return result;
}
