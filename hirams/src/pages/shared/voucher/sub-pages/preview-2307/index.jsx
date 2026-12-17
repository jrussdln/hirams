import usePreview2307 from "./usePreview2307.js";
import Preview2307View from "./Preview2307.jsx";

export default function Preview2307() {
  const state = usePreview2307();
  return <Preview2307View {...state} />;
}
