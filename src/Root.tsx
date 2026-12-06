import React from "react";
import { Composition } from "remotion";
import { IslandShort, ISLAND_FRAMES } from "./videos/island/Island";
import { RigTest, RIGTEST_FRAMES } from "./videos/rigtest/RigTest";

export const Root: React.FC = () => (
  <>
    <Composition id="RigTest" component={RigTest} durationInFrames={RIGTEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="IslandShort" component={IslandShort} durationInFrames={ISLAND_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
