// Runs before paint: applies the saved theme, density and motion settings so there's no flash.
// "system" leaves data-theme unset, so prefers-color-scheme decides (Dark when no preference).
export const THEME_SCRIPT = `(function(){try{var d=document.documentElement,s=localStorage;var t=s.getItem("cs-theme");if(t==="dark"||t==="light")d.setAttribute("data-theme",t);var n=s.getItem("cs-density");if(n==="comfortable")d.setAttribute("data-density","comfortable");if(s.getItem("cs-motion")==="reduce")d.setAttribute("data-motion","reduce");}catch(e){}})();`;
