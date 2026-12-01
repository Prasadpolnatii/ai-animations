import React from "react";
import { StarShot } from "./Star";
import { CaravanShot } from "./Caravan";
import { TempleShot } from "./Temple";
import { OrderShot } from "./Order";
import { DuskFlow, FlightFlow, GiftsFlow, HerodiumFlow, HouseFlow, PyramidsFlow, ShepherdsFlow } from "./Flow";

// The shots, by id: Google Flow clips (Flow.tsx), our own 3D scenes (star, caravan) and painted 2D
// motion graphics (Temple.tsx, Order.tsx). The earlier versions of the Flow shots (and the 3D
// Herodium) stay in Dusk.tsx, Herodium.tsx etc., unused.
// Each fills the frame and runs on its own clock (frame 0 = its first frame).
export const SHOT_COMPONENTS: Record<string, React.FC> = {
  star: StarShot,
  dusk: DuskFlow,
  house: HouseFlow,
  shepherds: ShepherdsFlow,
  caravan: CaravanShot,
  temple: TempleShot,
  herodium: HerodiumFlow,
  order: OrderShot,
  gifts: GiftsFlow,
  flight: FlightFlow,
  pyramids: PyramidsFlow,
};
