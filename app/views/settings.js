import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the settings panel (play settings first, everything else under
// More settings) used as its own screen from the title and as an overlay from pause.
import { useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { Button } from "../components/controls.js";
import { Choice, FieldGroup, KeyField, Slider, Toggle } from "../components/input.js";
import { Stack } from "../components/layout.js";
import { config } from "../config.js";
import { bindingsFor } from "../game/input.js";
import { en as strings } from "../locales/en.js";
import { defaultSettings } from "../schemas.js";
import { useGame } from "../state.js";
const actions = Object.keys(config.bindings);
const SettingChoice = ({
  name
}) => {
  const value = useGame(s => String(s.saved.settings[name]));
  const setSettings = useGame(s => s.setSettings);
  const text = strings.settings.options[name];
  const parse = v => ({
    [name]: name === "ballsPerGame" ? Number(v) : v
  });
  return _jsx(Choice, {
    label: text.label,
    hint: text.hint,
    value: value,
    options: Object.entries(text.choices).map(([v, label]) => ({
      value: v,
      label
    })),
    onChange: v => setSettings(parse(v))
  });
};
const SettingToggle = ({
  name
}) => {
  const checked = useGame(s => s.saved.settings[name]);
  const setSettings = useGame(s => s.setSettings);
  return _jsx(Toggle, {
    label: strings.settings.toggles[name].label,
    hint: strings.settings.toggles[name].hint,
    checked: checked,
    onChange: value => setSettings({
      [name]: value
    })
  });
};
const SoundSettings = () => {
  const effects = useGame(s => s.saved.settings.effectsVolume);
  const setSettings = useGame(s => s.setSettings);
  const {
    volumes
  } = strings.settings;
  const format = n => n === 0 ? volumes.off : volumes.percent(n);
  return _jsxs(FieldGroup, {
    title: strings.settings.sound,
    children: [_jsx(Slider, {
      label: volumes.effects,
      value: effects,
      format: format,
      onChange: v => setSettings({
        effectsVolume: v
      })
    }), _jsx(SettingChoice, {
      name: "soundStage"
    })]
  });
};
const KeyBindings = () => {
  const settings = useGame(s => s.saved.settings);
  const setSettings = useGame(s => s.setSettings);
  const assign = action => code => {
    const cleared = Object.fromEntries(actions.map(other => [other, bindingsFor(settings, other).filter(c => c !== code)]));
    setSettings({
      bindings: {
        ...cleared,
        [action]: [code]
      }
    });
  };
  return _jsxs(FieldGroup, {
    title: strings.settings.keys.heading,
    children: [actions.map(action => _jsx(KeyField, {
      label: strings.settings.actions[action],
      keys: bindingsFor(settings, action),
      change: strings.settings.keys.change,
      prompt: strings.settings.keys.press,
      none: strings.settings.keys.none,
      onChange: assign(action)
    }, action)), _jsx(Button, {
      onPress: () => setSettings({
        bindings: defaultSettings.bindings
      }),
      children: strings.settings.keys.reset
    })]
  });
};
const ClearScores = () => {
  const [stage, setStage] = useState("idle");
  const resetHighScores = useGame(s => s.resetHighScores);
  const text = strings.settings.reset;
  return _jsxs("div", {
    className: "clear-scores",
    children: [_jsx("span", {
      className: "choice-label",
      children: text.label
    }), _jsx("p", {
      className: "field-hint",
      children: text.hint
    }), stage === "idle" && _jsx(Button, {
      onPress: () => setStage("confirm"),
      children: text.label
    }), stage === "confirm" && _jsxs(Stack, {
      direction: "row",
      gap: "tight",
      children: [_jsx(Button, {
        tone: "primary",
        onPress: () => {
          resetHighScores();
          setStage("done");
        },
        children: text.confirm
      }), _jsx(Button, {
        onPress: () => setStage("idle"),
        children: text.cancel
      })]
    }), stage === "done" && _jsx("p", {
      className: "field-hint",
      role: "status",
      children: text.done
    })]
  });
};
export const SettingsPanel = ({
  advanced,
  onAdvanced,
  onDone
}) => _jsxs("section", {
  className: "settings",
  "aria-labelledby": "settings-heading",
  children: [_jsxs(Stack, {
    direction: "row",
    justify: "space-between",
    align: "center",
    children: [_jsx("h2", {
      id: "settings-heading",
      className: "overlay-heading",
      children: strings.settings.heading
    }), _jsx(Button, {
      tone: "primary",
      onPress: onDone,
      children: strings.settings.back
    })]
  }), _jsxs(FieldGroup, {
    title: strings.settings.play,
    children: [_jsx(SettingChoice, {
      name: "ballsPerGame"
    }), _jsx(SettingChoice, {
      name: "ballSave"
    }), _jsx(SettingChoice, {
      name: "camera"
    }), _jsx(SettingChoice, {
      name: "quality"
    }), _jsx("p", {
      className: "field-hint",
      children: strings.settings.nextGame
    })]
  }), _jsx(SoundSettings, {}), _jsxs("details", {
    className: "settings-more",
    open: advanced,
    onToggle: event => onAdvanced(event.currentTarget.open),
    children: [_jsx("summary", {
      children: strings.settings.advanced
    }), _jsxs("div", {
      className: "settings-more-body",
      children: [_jsxs(FieldGroup, {
        title: strings.settings.controls,
        children: [_jsx(SettingChoice, {
          name: "tilt"
        }), _jsx(SettingChoice, {
          name: "touchLayout"
        }), _jsx(SettingToggle, {
          name: "haptics"
        }), _jsx(SettingToggle, {
          name: "screenShake"
        }), _jsx(SettingChoice, {
          name: "reducedMotion"
        })]
      }), _jsx(KeyBindings, {}), _jsxs(FieldGroup, {
        title: strings.settings.graphics,
        children: [_jsx(SettingChoice, {
          name: "resolution"
        }), _jsx(SettingChoice, {
          name: "frameRate"
        }), _jsx(SettingChoice, {
          name: "antialias"
        }), _jsx(SettingChoice, {
          name: "shadows"
        }), _jsx(SettingChoice, {
          name: "gpu"
        }), _jsx(SettingToggle, {
          name: "frameReadout"
        })]
      }), _jsx(FieldGroup, {
        title: strings.settings.data,
        children: _jsx(ClearScores, {})
      })]
    })]
  })]
});
export const SettingsView = () => {
  const {
    advanced
  } = useSearch({
    from: "/settings"
  });
  const navigate = useNavigate();
  return _jsx("main", {
    className: "screen screen-scroll",
    children: _jsx(SettingsPanel, {
      advanced: advanced === true,
      onAdvanced: open => navigate({
        to: "/settings",
        search: {
          advanced: open || undefined
        },
        replace: true
      }),
      onDone: () => navigate({
        to: "/"
      })
    })
  });
};