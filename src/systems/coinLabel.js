// Coin label: an optional prefix text, the coin icon and the value text laid
// out as one row around x. Used everywhere a coin AMOUNT is shown, so the
// icon replaces the word "Coins"/"Münzen". Pure layout - no game logic.

const GAP_PREFIX = 8; // prefix text -> coin icon
const GAP_ICON = 6; // coin icon -> value text

/**
 * @param {Phaser.Scene} scene
 * @param {number} x anchor x (interpreted by align)
 * @param {number} y vertical centre of the row
 * @param {object} opts { value, size, style, align, prefix, depth }
 *   value  pre-formatted string, e.g. formatCoins(n)
 *   size   coin icon size in px (<= 24 uses the 'coinSmall' texture)
 *   style  Phaser text style, used for prefix and value
 *   align  'left' | 'center' | 'right' - how the row sits around x
 *   prefix optional text before the icon (e.g. "Total"/"Gesamt")
 *   depth  optional container depth
 * @returns {Phaser.GameObjects.Container} with setValue(text) and .icon
 */
export function coinLabel(scene, x, y, opts = {}) {
  const {
    value = '',
    size = 24,
    style = {},
    align = 'left',
    prefix = null,
    depth = null,
  } = opts;

  // The container sits at (0, 0) and children are positioned in scene
  // coordinates, so icon.x/icon.y are also the world position (callers can
  // tween other objects towards the icon).
  const container = scene.add.container(0, 0);
  const iconKey = size <= 24 ? 'coinSmall' : 'coin';
  const icon = scene.add.image(0, 0, iconKey).setDisplaySize(size, size);
  const prefixText = prefix ? scene.add.text(0, 0, prefix, style).setOrigin(0, 0.5) : null;
  const valueText = scene.add.text(0, 0, value, style).setOrigin(0, 0.5);

  const children = [];
  if (prefixText) children.push(prefixText);
  children.push(icon, valueText);
  container.add(children);
  if (depth !== null && depth !== undefined) container.setDepth(depth);

  function layout() {
    const prefixW = prefixText ? prefixText.width : 0;
    const valueW = valueText.width;
    const total =
      prefixW + (prefixText ? GAP_PREFIX : 0) + size + GAP_ICON + valueW;
    let left;
    if (align === 'center') left = x - total / 2;
    else if (align === 'right') left = x - total;
    else left = x;
    let cx = left;
    if (prefixText) {
      prefixText.setPosition(cx, y);
      cx += prefixW + GAP_PREFIX;
    }
    icon.setPosition(cx + size / 2, y);
    cx += size + GAP_ICON;
    valueText.setPosition(cx, y);
  }

  layout();

  container.setValue = (text) => {
    valueText.setText(text);
    layout();
  };
  container.icon = icon;
  return container;
}
