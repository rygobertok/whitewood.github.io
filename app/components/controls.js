import { jsx as _jsx } from "react/jsx-runtime";
export const Button = ({
  onPress,
  tone = "secondary",
  children
}) => _jsx("button", {
  type: "button",
  className: `button button-${tone}`,
  onClick: onPress,
  children: children
});
export const IconButton = ({
  onPress,
  label,
  children
}) => _jsx("button", {
  type: "button",
  className: "icon-button",
  onClick: onPress,
  "aria-label": label,
  title: label,
  children: children
});