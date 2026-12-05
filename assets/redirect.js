// Redirect root to the Academic Portfolio while preserving query and hash.
(function () {
    'use strict';
    location.replace(
        'https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/' +
        location.search +
        location.hash
    );
})();
