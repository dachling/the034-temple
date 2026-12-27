// Playwright's mouse click waits for steady pictures, which the CI's software renderer may not give for minutes (CI #54, #55, #59, #79).
// There, a click that times out before it was made is done inside the page instead, but only if a visitor could have made it:
// the button must be enabled, on the screen, and not covered by anything. Otherwise the click fails as before.
/**
 * Two temples share one software renderer, and the second then waits minutes for its first picture (100 s even on a fast computer, CI #79, #80;
 * 5 s when it is alone, as it is for a visitor). The pages already open stop drawing until the returned function is called; nothing else in them stops.
 */
export async function restOthers(browser) {
  const pages = browser.contexts().flatMap((c) => c.pages());
  const each = (f) => Promise.all(pages.map((p) => p.evaluate(f).catch(() => {})));
  await each(() => { if (window.__rest) return; const draw = window.requestAnimationFrame, held = []; window.__rest = { draw, held }; window.requestAnimationFrame = (f) => { held.push(f); return 0; }; });
  return () => each(() => { const r = window.__rest; if (!r) return; window.requestAnimationFrame = r.draw; delete window.__rest; for (const f of r.held) window.requestAnimationFrame(f); });
}

export function patientClicks(ctx, wait = 30000) {
  const open = ctx.newPage.bind(ctx);
  ctx.newPage = async () => {
    const page = await open(), click = page.click.bind(page);
    page.click = async (sel, opts) => {
      if (opts) return click(sel, opts);
      try { return await click(sel, { timeout: wait }); } catch (e) {
        if (!/Timeout/.test(e.message)) throw e;
        if (/performing click action/.test(e.message)) return; // the click was already sent; the page is slow to answer
        const el = await page.waitForSelector(sel, { state: 'attached' });
        const why = await el.evaluate((b) => {
          b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' }); // the tour page scrolls smoothly; measured mid-glide, the button seemed off the screen (CI #82)
          const r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          if (!r.width || !r.height) return 'not visible';
          if (b.disabled) return 'disabled';
          if (!hit) return 'off the screen';
          if (!b.contains(hit) && !hit.contains(b) && hit.closest('label')?.control !== b) return 'covered by ' + (hit.id || hit.className || hit.tagName);
          b.click(); return '';
        });
        if (why) throw new Error(`${sel} cannot be clicked: ${why}\n${e.message}`);
        console.log(`(slow machine: ${sel} was clicked inside the page)`);
      }
    };
    return page;
  };
}
