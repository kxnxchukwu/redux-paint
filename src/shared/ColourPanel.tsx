import { ReactElement } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  currentStrokeSelector,
  setStrokeColour,
} from "../modules/currentStroke/slice";

// Classic Paint palette, with names for screen readers.
const COLOURS: { value: string; name: string }[] = [
  { value: "#000000", name: "Black" },
  { value: "#808080", name: "Grey" },
  { value: "#c0c0c0", name: "Silver" },
  { value: "#ffffff", name: "White" },
  { value: "#800000", name: "Maroon" },
  { value: "#ff0000", name: "Red" },
  { value: "#808000", name: "Olive" },
  { value: "#ffff00", name: "Yellow" },
  { value: "#008000", name: "Green" },
  { value: "#00ff00", name: "Lime" },
  { value: "#008080", name: "Teal" },
  { value: "#00ffff", name: "Cyan" },
  { value: "#000080", name: "Navy" },
  { value: "#0000ff", name: "Blue" },
  { value: "#800080", name: "Purple" },
  { value: "#ff00ff", name: "Magenta" },
  { value: "#808040", name: "Khaki" },
  { value: "#ffff80", name: "Light yellow" },
  { value: "#004040", name: "Dark teal" },
  { value: "#00ff80", name: "Spring green" },
  { value: "#0080ff", name: "Azure" },
  { value: "#80ffff", name: "Light cyan" },
  { value: "#004080", name: "Dark blue" },
  { value: "#8080ff", name: "Periwinkle" },
  { value: "#8000ff", name: "Violet" },
  { value: "#ff0080", name: "Rose" },
  { value: "#804000", name: "Brown" },
  { value: "#ff8040", name: "Orange" },
];

const normalise = (colour: string) =>
  colour.length === 4
    ? `#${colour[1]}${colour[1]}${colour[2]}${colour[2]}${colour[3]}${colour[3]}`.toLowerCase()
    : colour.toLowerCase();

export const ColourPanel = (): ReactElement => {
  const dispatch = useDispatch();
  const { colour: current, erasing } = useSelector(currentStrokeSelector);
  const selected = normalise(current);

  return (
    <section
      className="window panel colours-panel"
      aria-labelledby="colours-panel-title"
    >
      <div className="title-bar">
        <h2 className="title-bar-text" id="colours-panel-title">
          Colours
        </h2>
      </div>
      <div
        className="window-body colours"
        role="group"
        aria-labelledby="colours-panel-title"
      >
        {COLOURS.map(({ value, name }) => (
          <button
            key={value}
            type="button"
            className="colour"
            style={{ background: value }}
            aria-label={name}
            aria-pressed={!erasing && selected === value}
            title={name}
            onClick={() => dispatch(setStrokeColour(value))}
          />
        ))}
      </div>
    </section>
  );
};
