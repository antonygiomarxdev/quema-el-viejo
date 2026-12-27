const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 3.7) * 43758.5453;
  return x - Math.floor(x);
};

const lights = Array.from({ length: 40 }, (_, i) => {
  const x = (rand(i) * 1200).toFixed(0);
  const y = (462 + rand(i + 60) * 32).toFixed(0);
  return `<circle cx="${x}" cy="${y}" r="${(1 + rand(i + 9) * 1.3).toFixed(1)}" opacity="${(0.3 + rand(i + 3) * 0.5).toFixed(2)}"/>`;
}).join("");

/** El volcán y las luces del pueblo, al fondo de la portada. */
export const VOLCANO = `<path transform="translate(236 74) scale(.84 .85)" d="M-300 500V430C-40 440 200 350 360 215C430 155 478 84 506 60C516 52 530 58 541 54C552 50 566 56 575 67C650 170 740 330 900 390C1010 420 1100 410 1240 420V500Z"/><path d="M0 500V452C200 424 380 452 600 457C820 442 1000 472 1200 442V500Z"/>${lights}`;
