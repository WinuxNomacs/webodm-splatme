// On every page. On the Dashboard starts SplatMe's parts of it (Dashboard.jsx, built by WebODM's webpack): the New
// Task With Splats button, which opens the new task on SplatMe's Tasks page, and a task panel's line with its
// splats and Open in SplatMe. Splats are trained on SplatMe's Tasks page, not through WebODM's task panel hook, whose
// first answer drops the other plugins' buttons. In the side menu, Node Settings only for staff.
(function(){
    // Not through WebODM's hooks (addNewTaskButton, addTaskActionButton): they keep only the first plugin's answer,
    // and an immediate one from SplatMe would drop another plugin's button that answers after loading its script
    // Started once the page is parsed: plugins' scripts load in the page's head, and Dashboard.js watches
    // document.body, which a fast (cached) import could otherwise find missing
    // Its bundle's URL carries the version plugin.py's bundles answers, so that a browser does not keep the old one
    // after an upgrade; without an answer, the bundle as it is
    function startDashboard(){
        function load(version){
            var query = version ? "?v=" + encodeURIComponent(version) : "", style = document.createElement("link");
            style.rel = "stylesheet";
            style.href = "/plugins/splatme/build/Dashboard.css" + query;
            document.head.appendChild(style);
            PluginsAPI.SystemJS.import("splatme/build/Dashboard.js" + query).then(function(m){ (m["default"] || m)(); });
        }
        if (!window.fetch) return load("");
        fetch("/plugins/splatme/bundles", {credentials: "same-origin", cache: "no-store"}).then(function(response){
            return response.ok ? response.json() : {};
        }).then(function(versions){ load(versions.Dashboard); }, function(){ load(""); });
    }
    if (/^\/dashboard\//.test(window.location.pathname)){
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startDashboard);
        else startDashboard();
    }

    // SplatMe → Node Settings opens the admin page, for staff; WebODM hides no item of a plugin's submenu, so it is
    // taken out for anyone without Administration (WebODM draws it, with its Plugins link, only for staff)
    function hideNodeSettings(){
        var menu = document.getElementById("side-menu");
        if (!menu || menu.querySelector('a[href="/admin/app/plugin/"]')) return;
        var links = menu.querySelectorAll('ul a[href="/plugins/splatme/admin/"]');
        for (var i = 0; i < links.length; i++) links[i].parentNode.parentNode.removeChild(links[i].parentNode);
    }
    // WebODM gives a plugin no timer: a page of a signed-in user (it has the side menu) has SplatMe take over the
    // trainings that lost their worker (WebODM's worker restarted), at most every 30 s (training.revive)
    function revive(){
        if (!document.getElementById("side-menu") || !window.fetch) return;
        fetch("/api/plugins/splatme/revive", {credentials: "same-origin"})["catch"](function(){});
    }
    // Plugins' scripts load in the page's head, before the side menu
    function ready(){ hideNodeSettings(); revive(); }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready);
    else ready();
})();
