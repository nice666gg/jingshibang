// Xcode 26.3（Swift 6.2）对 expo-modules-jsi 的并发检查更严格，
// 会把非 Sendable 指针捕获进 @JavaScriptActor 闭包判为错误。
// 用包内自带的 UncheckedSendable 包装即可通过编译。
const fs = require('node:fs');

const file =
  'node_modules/expo-modules-jsi/apple/Sources/ExpoModulesJSI/Runtime/Values/JavaScriptObject.swift';

let source = fs.readFileSync(file, 'utf8');
const marker = 'nonisolated(unsafe) let slot = buffer.baseAddress!';

if (!source.includes(marker)) {
  console.log('skip: already patched or upstream changed');
  process.exit(0);
}

const replacements = [
  [marker, 'let slot = UncheckedSendable(buffer.baseAddress!)'],
  ['expo.emplaceUndefined(slot)', 'expo.emplaceUndefined(slot.value)'],
  ['expo.destroyValues(slot, 1)', 'expo.destroyValues(slot.value, 1)'],
  ['JavaScriptValue.Slot(slot)', 'JavaScriptValue.Slot(slot.value)'],
  ['body(slot.pointee)', 'body(slot.value.pointee)'],
];

for (const [from, to] of replacements) {
  if (!source.includes(from)) {
    throw new Error(`unexpected expo-modules-jsi source, missing: ${from}`);
  }
  source = source.replace(from, to);
}

fs.writeFileSync(file, source);
console.log('patched expo-modules-jsi for Xcode 26.3');
