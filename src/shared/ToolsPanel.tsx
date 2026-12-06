import { ReactElement } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  currentStrokeSelector,
  setBrushSize,
  setErasing,
} from "../modules/currentStroke/slice";
import { BRUSH_SIZES } from "../constants";

const SIZE_NAMES: Record<number, string> = {
  2: "Fine",
  5: "Medium",
  10: "Thick",
  20: "Extra thick",
};

export const ToolsPanel = (): ReactElement => {
  const dispatch = useDispatch();
  const { width, erasing } = useSelector(currentStrokeSelector);

  return (
    <section className="window panel" aria-labelledby="tools-panel-title">
      <div className="title-bar">
        <h2 className="title-bar-text" id="tools-panel-title">
          Tools
        </h2>
      </div>
      <div className="window-body tools">
        <div className="field-row" role="group" aria-label="Tool">
          <button
            type="button"
            aria-pressed={!erasing}
            onClick={() => dispatch(setErasing(false))}
          >
            Brush
          </button>
          <button
            type="button"
            aria-pressed={erasing}
            onClick={() => dispatch(setErasing(true))}
          >
            Eraser
          </button>
        </div>
        <div className="sizes" role="group" aria-label="Size">
          {BRUSH_SIZES.map((size) => (
            <button
              key={size}
              type="button"
              className="size"
              aria-label={`${SIZE_NAMES[size]} (${size} pixels)`}
              title={`${SIZE_NAMES[size]} (${size}px)`}
              aria-pressed={width === size}
              onClick={() => dispatch(setBrushSize(size))}
            >
              {/* Drawn at 3/4 scale so the largest fits in the button. */}
              <span
                className="size-dot"
                style={{ width: size * 0.75 + 1, height: size * 0.75 + 1 }}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
