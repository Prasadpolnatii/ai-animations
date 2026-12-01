import React from "react";
import { StarShot } from "./Star";
import { DuskShot } from "./Dusk";
import { ShepherdsShot } from "./Shepherds";
import { CaravanShot } from "./Caravan";
import { FlightShot } from "./Flight";
import { HouseShot } from "./House";
import { HerodiumShot } from "./Herodium";
import { GiftsShot } from "./Gifts";
import { PyramidsShot } from "./Pyramids";

// The 3D shots, by id. Each fills the frame and runs on its own clock (frame 0 = its first frame).
export const SHOT_COMPONENTS: Record<string, React.FC> = {
  star: StarShot,
  dusk: DuskShot,
  house: HouseShot,
  shepherds: ShepherdsShot,
  caravan: CaravanShot,
  herodium: HerodiumShot,
  gifts: GiftsShot,
  flight: FlightShot,
  pyramids: PyramidsShot,
};
