import fs from 'fs';
import path from 'path';

// main.js is a plain script WebODM loads on every page: run as the page runs it, over a side menu as WebODM draws it
const script = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');

function sideMenu(staff){
    document.body.innerHTML = `<ul id="side-menu">
        <li><a href="#">SplatMe</a><ul class="nav nav-second-level">
            <li><a href="/plugins/splatme/">Tasks</a></li>
            <li><a href="/plugins/splatme/settings/">Settings</a></li>
            <li><a href="/plugins/splatme/admin/">Node Settings</a></li>
        </ul></li>
        ${staff ? `<li><a href="#">Administration</a><ul class="nav nav-second-level">
            <li><a href="/admin/app/plugin/">Plugins</a></li>
            <li><a href="/plugins/splatme/admin/">SplatMe</a></li>
        </ul></li>` : ""}
    </ul>`;
    window.fetch = jest.fn(() => Promise.resolve({ok: true, json: () => ({})}));
    new Function(script)();
    if (document.readyState === "loading") document.dispatchEvent(new Event("DOMContentLoaded"));
}
const links = () => [...document.querySelectorAll('a[href="/plugins/splatme/admin/"]')].map(a => a.textContent);

describe("main.js", () => {
    test("takes Node Settings out of SplatMe's menu for anyone without Administration", () => {
        sideMenu(false);
        expect(links()).toEqual([]);
        expect(document.querySelector('a[href="/plugins/splatme/settings/"]')).not.toBeNull();
    });

    test("leaves Node Settings and Administration's SplatMe to staff", () => {
        sideMenu(true);
        expect(links()).toEqual(["Node Settings", "SplatMe"]);
    });

    test("asks SplatMe to take over lost trainings on a signed-in page", () => {
        sideMenu(false);
        expect(window.fetch).toHaveBeenCalledWith("/api/plugins/splatme/revive", {credentials: "same-origin"});
    });
});
