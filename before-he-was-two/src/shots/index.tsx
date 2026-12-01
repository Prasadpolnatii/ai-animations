import React from "react";
import { StarShot } from "./Star";
import { CaravanShot } from "./Caravan";
import { HerodiumShot } from "./Herodium";
import { DuskFlow, FlightFlow, GiftsFlow, HouseFlow, PyramidsFlow, ShepherdsFlow } from "./Flow";

// The shots, by id: Google Flow clips (Flow.tsx) and our own 3D scenes (star, caravan, Herodium).
// The earlier low-poly versions of the Flow shots stay in Dusk.tsx etc.
// Each fills the frame and runs on its own clock (frame 0 = its first frame).
export const SHOT_COMPONENTS: Record<string, React.FC> = {
  star: StarShot,
  dusk: DuskFlow,
  house: HouseFlow,
  shepherds: ShepherdsFlow,
  caravan: CaravanShot,
  herodium: HerodiumShot,
  gifts: GiftsFlow,
  flight: FlightFlow,
  pyramids: PyramidsFlow,
};
