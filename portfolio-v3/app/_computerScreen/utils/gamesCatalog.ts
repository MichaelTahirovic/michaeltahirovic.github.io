export interface OsGameConfig {
  id: string;
  unityGameId?: string;
  tabId: string;
  title: string;
  icon: string;
  embedUrl: string;
  externalUrl: string;
  adamModeOnly?: boolean;
}

export const STANDARD_OS_GAMES: readonly OsGameConfig[] = [
  {
    id: "cowboys-on-the-moon",
    unityGameId: "3e705ac4-6ac1-4a83-b99a-dcbfc0bae2a5",
    tabId: "tab-game-cowboys-on-the-moon",
    title: "Cowboys on the Moon",
    icon: "/media/desk/controller.png",
    embedUrl:
      "https://play.unity.com/api/v1/games/game/3e705ac4-6ac1-4a83-b99a-dcbfc0bae2a5/build/latest/frame",
    externalUrl:
      "https://play.unity.com/en/games/3e705ac4-6ac1-4a83-b99a-dcbfc0bae2a5/cowboys-on-the-moon",
  },
  {
    id: "portfolio-project",
    unityGameId: "e70c8b82-f856-4797-8bc4-5ea2d0387d59",
    tabId: "tab-game-portfolio-project",
    title: "Portfolio Project",
    icon: "/media/desk/controller.png",
    embedUrl:
      "https://play.unity.com/api/v1/games/game/e70c8b82-f856-4797-8bc4-5ea2d0387d59/build/latest/frame",
    externalUrl:
      "https://play.unity.com/en/games/e70c8b82-f856-4797-8bc4-5ea2d0387d59/portfolio-project",
  },
  {
    id: "2-player-car-obstacle-game",
    unityGameId: "ec60e3a6-4181-4835-8176-aca1bbc4497d",
    tabId: "tab-game-2-player-car-obstacle-game",
    title: "2 Player Car Obstacle Game",
    icon: "/media/desk/controller.png",
    embedUrl:
      "https://play.unity.com/api/v1/games/game/ec60e3a6-4181-4835-8176-aca1bbc4497d/build/latest/frame",
    externalUrl:
      "https://play.unity.com/en/games/ec60e3a6-4181-4835-8176-aca1bbc4497d/2-player-car-obstacle-game",
  },
  {
    id: "cat-runner",
    tabId: "tab-game-cat-runner",
    title: "CatRunner",
    icon: "/media/desk/controller.png",
    embedUrl: "/games/cat-runner/index.html",
    externalUrl: "https://michaeltahirovic.github.io/cat-runner/",
  },
];

export const ADAM_MODE_GAMES: readonly OsGameConfig[] = [
  {
    id: "adamball-1",
    unityGameId: "b8ccd9e6-b45f-40ac-94eb-4abd85b5d136",
    tabId: "tab-game-adamball-1",
    title: "Adamball 1",
    icon: "/media/desk/controller.png",
    embedUrl:
      "https://play.unity.com/api/v1/games/game/b8ccd9e6-b45f-40ac-94eb-4abd85b5d136/build/latest/frame",
    externalUrl:
      "https://play.unity.com/en/games/b8ccd9e6-b45f-40ac-94eb-4abd85b5d136/adamball-1",
    adamModeOnly: true,
  },
  {
    id: "adamball-2",
    unityGameId: "9861b834-47e4-4431-9468-e812f30b75f7",
    tabId: "tab-game-adamball-2",
    title: "Adamball 2",
    icon: "/media/desk/controller.png",
    embedUrl:
      "https://play.unity.com/api/v1/games/game/9861b834-47e4-4431-9468-e812f30b75f7/build/latest/frame",
    externalUrl:
      "https://play.unity.com/en/games/9861b834-47e4-4431-9468-e812f30b75f7/adamball-2",
    adamModeOnly: true,
  },
  {
    id: "sisyphadam",
    unityGameId: "5cd1217d-4b59-40ab-8b8b-5f5208cf898d",
    tabId: "tab-game-sisyphadam",
    title: "Sisyphadam",
    icon: "/media/desk/controller.png",
    embedUrl:
      "https://play.unity.com/api/v1/games/game/5cd1217d-4b59-40ab-8b8b-5f5208cf898d/build/latest/frame",
    externalUrl:
      "https://play.unity.com/en/games/5cd1217d-4b59-40ab-8b8b-5f5208cf898d/sisyphadam",
    adamModeOnly: true,
  },
  {
    id: "adamchinko",
    unityGameId: "98e5a7c4-0b94-449f-a6b1-49cce3a76159",
    tabId: "tab-game-adamchinko",
    title: "Adamchinko",
    icon: "/media/desk/controller.png",
    embedUrl:
      "https://play.unity.com/api/v1/games/game/98e5a7c4-0b94-449f-a6b1-49cce3a76159/build/latest/frame",
    externalUrl:
      "https://play.unity.com/en/games/98e5a7c4-0b94-449f-a6b1-49cce3a76159/adamchinko",
    adamModeOnly: true,
  },
  {
    id: "keemstar-spaghetti",
    unityGameId: "770c9ee1-445b-4694-9f87-440d2c2454c3",
    tabId: "tab-game-keemstar-spaghetti",
    title: "Keemstar Is Outside Your Home Screaming at You While You Cook Spaghetti",
    icon: "/media/desk/controller.png",
    embedUrl:
      "https://play.unity.com/api/v1/games/game/770c9ee1-445b-4694-9f87-440d2c2454c3/build/latest/frame",
    externalUrl:
      "https://play.unity.com/en/games/770c9ee1-445b-4694-9f87-440d2c2454c3/keemstar-is-outside-your-home-screaming-at-you-while-you-cook-spaghetti",
    adamModeOnly: true,
  },
];

export const OS_GAMES: readonly OsGameConfig[] = [
  ...STANDARD_OS_GAMES,
  ...ADAM_MODE_GAMES,
];

export const ALLOWED_UNITY_GAME_IDS = new Set<string>(
  OS_GAMES.map((game) => game.unityGameId).filter((id): id is string => Boolean(id))
);
