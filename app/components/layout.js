import { jsx as _jsx } from "react/jsx-runtime";
const space = value => `var(--space-${value})`;
export const Box = ({
  as: Tag = "div",
  pad = "none",
  className,
  label,
  children
}) => _jsx(Tag, {
  className: className,
  "aria-label": label,
  style: {
    padding: space(pad)
  },
  children: children
});
export const Stack = ({
  as: Tag = "div",
  pad = "none",
  gap = "base",
  direction = "column",
  align,
  justify,
  className,
  label,
  children
}) => _jsx(Tag, {
  className: className,
  "aria-label": label,
  style: {
    display: "flex",
    flexDirection: direction,
    gap: space(gap),
    padding: space(pad),
    alignItems: align,
    justifyContent: justify
  },
  children: children
});
export const Overlay = ({
  label,
  children
}) => _jsx("section", {
  className: "overlay",
  role: "dialog",
  "aria-modal": "true",
  "aria-label": label,
  children: _jsx(Stack, {
    align: "center",
    justify: "center",
    gap: "loose",
    pad: "loose",
    className: "overlay-panel",
    children: children
  })
});