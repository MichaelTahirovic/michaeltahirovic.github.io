"use client";

import { TABLE_LAMP_POSITION_CLASS, useRoomLighting } from "./roomLighting";

export default function TableLamp() {
  const { isLampOn } = useRoomLighting();

  return (
    <div
      aria-hidden="true"
      className={`${TABLE_LAMP_POSITION_CLASS} pointer-events-none select-none`}
    >
      <img
        src="/media/desk/tableLamp.png"
        alt=""
        draggable={false}
        decoding="async"
        className="w-full h-full object-contain pointer-events-none select-none"
      />


      {/* Inner warm bulb glint inside the shade rim when lit */}
      {isLampOn && (
        <div
          className="room-lamp-ambience absolute left-[86.7%] top-[28.4%] -translate-x-1/2 -translate-y-1/2 w-[32%] aspect-[1.6/1] -rotate-[34deg] rounded-full pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(255, 250, 224, 0.92) 0%, rgba(255, 214, 138, 0.48) 45%, transparent 80%)",
          }}
        />
      )}
    </div>
  );
}
