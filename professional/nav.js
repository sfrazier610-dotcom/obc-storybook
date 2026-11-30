/* Professional pages without app.js: menu toggle for the shared header. */
(function(){var b=document.querySelector('.top .menu'),n=document.getElementById('nav');if(!b||!n)return;
b.addEventListener('click',function(){var o=b.getAttribute('aria-expanded')==='true';b.setAttribute('aria-expanded',String(!o));n.classList.toggle('open',!o);});
document.addEventListener('keydown',function(e){if(e.key!=='Escape'||b.getAttribute('aria-expanded')!=='true')return;b.setAttribute('aria-expanded','false');n.classList.remove('open');b.focus();});})();
/* Skip target and sticky crisis offset. Main is focusable; anchors clear the crisis bar. */
(function(){var main=document.getElementById('main');if(main&&!main.hasAttribute('tabindex'))main.setAttribute('tabindex','-1');
var crisis=document.querySelector('.crisis');function fit(){var h=crisis?Math.ceil(crisis.getBoundingClientRect().height):0;document.documentElement.style.setProperty('--crisis-h',h+'px');}
fit();if(crisis&&window.ResizeObserver)new ResizeObserver(fit).observe(crisis);else window.addEventListener('resize',fit);})();
/* Hide the medication launch special after January 1, 2027, America/Denver (MST, UTC-7). */
(function(){var end=new Date('2027-01-02T00:00:00-07:00');if(Date.now()<end.getTime())return;document.querySelectorAll('.launch-special').forEach(function(el){el.hidden=true;});})();
