import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: settings inputs: a segmented choice (a radio group), a
// switch-style toggle (a checkbox), and a key binding field that captures the next key.
import { useEffect, useId, useState } from "react";
export const Choice = ({
  label,
  hint,
  value,
  options,
  onChange
}) => {
  const name = useId();
  return _jsxs("fieldset", {
    className: "choice",
    children: [_jsx("legend", {
      className: "choice-label",
      children: label
    }), hint !== undefined && _jsx("p", {
      className: "field-hint",
      children: hint
    }), _jsx("div", {
      className: "choice-options",
      children: options.map(option => _jsxs("label", {
        className: "choice-option",
        children: [_jsx("input", {
          type: "radio",
          name: name,
          value: option.value,
          checked: option.value === value,
          onChange: () => onChange(option.value)
        }), _jsx("span", {
          children: option.label
        })]
      }, option.value))
    })]
  });
};
export const Toggle = ({
  label,
  hint,
  checked,
  onChange
}) => _jsxs("label", {
  className: "toggle",
  children: [_jsxs("span", {
    className: "toggle-text",
    children: [_jsx("span", {
      className: "choice-label",
      children: label
    }), hint !== undefined && _jsx("span", {
      className: "field-hint",
      children: hint
    })]
  }), _jsx("input", {
    type: "checkbox",
    role: "switch",
    checked: checked,
    onChange: event => onChange(event.target.checked)
  }), _jsx("span", {
    className: "toggle-track",
    "aria-hidden": "true"
  })]
});
// A key's printed name: letters and digits bare, arrows as arrows, and the
// few punctuation keys a pinball layout uses as their characters.
const named = {
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  Slash: "/",
  Backslash: "\\",
  Period: ".",
  Comma: ",",
  Semicolon: ";",
  Quote: "'",
  BracketLeft: "[",
  BracketRight: "]",
  Minus: "-",
  Equal: "=",
  Escape: "Esc"
};
export const keyName = code => named[code] ?? code.replace(/^Key/, "").replace(/^Digit/, "").replace(/^(Shift|Control|Alt|Meta)(Left|Right)$/, "$2 $1").trim();
export const KeyField = ({
  label,
  keys,
  change,
  prompt,
  none,
  onChange
}) => {
  const [listening, setListening] = useState(false);
  useEffect(() => {
    if (!listening) return undefined;
    const capture = event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      setListening(false);
      if (event.code !== "Escape") onChange(event.code);
    };
    window.addEventListener("keydown", capture, {
      capture: true
    });
    return () => window.removeEventListener("keydown", capture, {
      capture: true
    });
  }, [listening, onChange]);
  return _jsxs("div", {
    className: "key-field",
    children: [_jsx("span", {
      className: "choice-label",
      children: label
    }), _jsx("span", {
      className: "key-caps",
      children: keys.length === 0 ? none : keys.map(code => _jsx("kbd", {
        children: keyName(code)
      }, code))
    }), _jsx("button", {
      type: "button",
      className: "button button-small",
      "aria-pressed": listening,
      onClick: () => setListening(!listening),
      children: listening ? prompt : change
    })]
  });
};
export const FieldGroup = ({
  title,
  children
}) => _jsxs("section", {
  className: "field-group",
  "aria-label": title,
  children: [_jsx("h3", {
    className: "field-group-title",
    children: title
  }), children]
});
export const Slider = ({
  label,
  value,
  onChange,
  format
}) => _jsxs("label", {
  className: "slider",
  children: [_jsxs("span", {
    className: "slider-head",
    children: [_jsx("span", {
      className: "choice-label",
      children: label
    }), _jsx("output", {
      className: "slider-value",
      children: format(value)
    })]
  }), _jsx("input", {
    type: "range",
    min: 0,
    max: 100,
    step: 5,
    value: value,
    "aria-valuetext": format(value),
    onChange: event => onChange(Number(event.target.value))
  })]
});