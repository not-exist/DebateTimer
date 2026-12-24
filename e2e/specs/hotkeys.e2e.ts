import { clearPersistedState, resetToFirstStage, wake } from "../support/app.ts";

/**
 * 最值钱的守卫。
 *
 * src/core/hotkeys.ts 顶部注释点名的现场最容易踩的坑：改辩题 / 改时长时，
 * 输入框里的空格、回车、字母被当成快捷键，计时器被误启停。
 * 规则是"焦点在可编辑元素里时单键快捷键一律屏蔽（Esc 例外）"。
 */
describe("hotkey guard while typing", () => {
  beforeEach(async () => {
    await resetToFirstStage();
  });

  after(async () => {
    // 两个用例都改过辩题，清掉持久状态，下一次启动回到默认值
    await clearPersistedState();
  });

  it("space with focus in the topic input does not start the timer", async () => {
    await browser.keys(["t"]); // 快捷键 T 打开辩题编辑
    const input = $("header input");
    await input.waitForDisplayed();
    // 输入框不会自动聚焦，必须点一下——这也正是现场的真实操作顺序
    await input.click();
    await expect(input).toBeFocused();

    await browser.keys([" "]); // 关键一击
    await browser.pause(300);

    await wake();
    // 计时器仍是 idle：控制条上还是「开始」，没有变成「暂停」
    await expect($("button=开始")).toBeDisplayed();

    await browser.keys(["Escape"]);
    await browser.pause(200);
    await expect($("header input")).not.toExist();
  });

  it("topic can be edited and submitted", async () => {
    await browser.keys(["t"]);
    const input = $("header input");
    await input.waitForDisplayed();
    await input.click();

    // clearValue 走 Element Clear：chromedriver 对齐语义以 blur 收尾 → TopicHeader 的
    // onblur=commit 立刻关编辑态、移除 input（后续句柄必 stale），且不派发 input 事件，
    // bind:value 拿不到清空。改走真实用户路径：全选 + 退格（input 事件齐全，编辑态不关）。
    await browser.keys(["Control", "a"]);
    await browser.keys(["Backspace"]);
    await input.addValue("e2e-topic");
    await browser.keys(["Enter"]); // 输入框自己吞掉 Enter 并提交

    await expect($("header input")).not.toExist();
    // header 里还有正方/反方两个队名按钮，限定到辩题按钮本身
    await expect($('[data-testid="topic-button"]')).toHaveText("e2e-topic");
  });
});

describe("help overlay hotkey", () => {
  it("h opens the help overlay and h closes it again", async () => {
    await wake();
    const help = $('[role="dialog"][aria-label="快捷键"]');

    await browser.keys(["h"]);
    await expect(help).toBeDisplayed();

    // 浮层闸门只放行 Esc；帮助单独打开时 H 是例外，否则「H 显示 / 隐藏本帮助」就成了空话
    await browser.keys(["h"]);
    await browser.pause(200);
    await expect(help).not.toBeDisplayed();
  });
});
