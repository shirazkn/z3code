import { EnvironmentId } from "@t3tools/contracts";
import { describe, expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import "~/index.css";
import { render } from "../../../test/render";

vi.mock(import("~/assets/longLivedAssetUrls"), () => ({
  useLongLivedAssetUrl: () => ({
    _tag: "Success",
    url: "about:blank",
    expiresAt: Date.now() + 60 * 60_000,
  }),
}));
vi.mock(import("~/assets/assetUrls"), async (importOriginal) => ({
  ...(await importOriginal()),
  useAssetUrlRefresh: () => async () => "about:blank",
}));

import { HtmlRenderFrame } from "./HtmlRenderFrame";

describe("HtmlRenderFrame", () => {
  it("remounts the embed iframe when Reload is clicked", async () => {
    await using screen = await render(
      <HtmlRenderFrame
        environmentId={EnvironmentId.make("environment")}
        htmlRender={{ attachmentId: "reloadable", title: "Stuck Embed", height: 240 }}
        threadRef={undefined}
      />,
    );

    const firstIframe = screen.getByTitle("Stuck Embed").element();
    await userEvent.click(screen.getByRole("button", { name: "Reload" }));
    await vi.waitFor(() => {
      expect(screen.getByTitle("Stuck Embed").element()).not.toBe(firstIframe);
    });
  });
});
