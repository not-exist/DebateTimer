import { clearPersistedState, wake } from "../support/app.ts";

/**
 * 背景偏好：设置面板里选择内置图片或 HTML 壁纸并持久化（localStorage，见 src/core/storage.ts）。
 * 默认「无背景」；「无背景」按钮文本刻意避开面板 header 的「关闭」，e2e 探针不撞车。
 */
describe("background preference", () => {
  beforeEach(async () => {
    await clearPersistedState();
    await browser.refresh();
    await expect($("main")).toBeDisplayed();
  });

  after(async () => {
    await clearPersistedState();
    await browser.refresh();
    await expect($("main")).toBeDisplayed();
  });

  async function openSettings() {
    await wake();
    await $("button=赛制").click();
    const dialog = $('[role="dialog"][aria-label="赛制设置"]');
    await expect(dialog).toBeDisplayed();
    return dialog;
  }

  async function persistedBackground(): Promise<string> {
    return browser.execute(() => {
      const raw = localStorage.getItem("debatetimer:v1");
      return raw
        ? (JSON.parse(raw) as { preferences: { background: string } }).preferences.background
        : "";
    });
  }

  it("selected background persists across reload", async () => {
    const dialog = await openSettings();
    await dialog.$("button=背景一").click();
    // 背景清单由构建时扫描 static/backgrounds 生成，id = 含扩展名的文件名
    expect(await persistedBackground()).toBe("背景一.jpg");
    // 同一 id 也挂在设置面板的选择按钮上，必须限定 img（下方 HTML 壁纸同理限定 iframe），
    // 否则严格模式下 `$()` 多匹配抛错、非严格模式下顺序也不保证取到渲染层
    await expect($('img[data-background-id="背景一.jpg"]')).toBeDisplayed();
    expect(await $('img[data-background-id="背景一.jpg"]').getTagName()).toBe("img");

    await dialog.$("button=关闭").click();
    await browser.refresh();
    const reopened = await openSettings();
    // 激活态是追加 "border-accent text-accent"；btn 常量自带 hover:border-accent，
    // 裸 substring "border-accent" 对未激活按钮也会命中，必须连 token 一起断言
    expect(await reopened.$("button=背景一").getAttribute("class")).toContain(
      "border-accent text-accent",
    );
    expect(await reopened.$("button=无背景").getAttribute("class")).not.toContain(
      "border-accent text-accent",
    );
  });

  it("bundled HTML wallpaper renders in a sandboxed iframe and persists", async () => {
    const dialog = await openSettings();
    await dialog.$('[data-background-id="奶龙娘-动态壁纸.html"]').click();
    expect(await persistedBackground()).toBe("奶龙娘-动态壁纸.html");

    const iframe = $('iframe[data-background-id="奶龙娘-动态壁纸.html"]');
    await expect(iframe).toBeDisplayed();
    expect(await iframe.getTagName()).toBe("iframe");
    expect(await iframe.getAttribute("data-background-kind")).toBe("html");
    expect(await iframe.getAttribute("sandbox")).toBe("allow-scripts");
    expect(decodeURIComponent(await iframe.getAttribute("src"))).toContain(
      "/backgrounds/奶龙娘-动态壁纸.html",
    );
    expect(
      await browser.execute(() => {
        const element = document.querySelector<HTMLIFrameElement>(
          'iframe[data-background-id="奶龙娘-动态壁纸.html"]',
        );
        return element ? getComputedStyle(element).pointerEvents : "missing";
      }),
    ).toBe("none");

    await dialog.$("button=关闭").click();
    await browser.refresh();
    const reopened = await openSettings();
    expect(
      await reopened.$('[data-background-id="奶龙娘-动态壁纸.html"]').getAttribute("class"),
    ).toContain("border-accent text-accent");

    await reopened.$("button=无背景").click();
    expect(await persistedBackground()).toBe("off");
    expect(await iframe.isExisting()).toBe(false);
  });

  it("defaults to no background and switching back persists", async () => {
    // 启动即持久化默认值（onMount → loadStage → config.save，见 +page.svelte:113），故为 "off" 非空键
    expect(await persistedBackground()).toBe("off");

    const dialog = await openSettings();
    await dialog.$("button=背景二").click();
    expect(await persistedBackground()).toBe("背景二.png");
    await dialog.$("button=无背景").click();
    expect(await persistedBackground()).toBe("off");

    await dialog.$("button=关闭").click();
    await browser.refresh();
    const reopened = await openSettings();
    expect(await reopened.$("button=无背景").getAttribute("class")).toContain(
      "border-accent text-accent",
    );
  });
});
