// Set the theme before first paint to avoid a flash.
// Defaults to dark to match Prathamesh_Deshmukh_Academic_Portfolio seamlessly,
// while honoring any explicit user choice saved in localStorage.
(function () {
    'use strict';
    var t = null;
    try { t = localStorage.getItem('theme'); } catch (e) {}
    if (t !== 'light' && t !== 'dark') t = 'dark';
    document.documentElement.dataset.theme = t;
    document.documentElement.classList.add('js');
})();
