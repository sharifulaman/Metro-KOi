import { LEAFLET_CSS, LEAFLET_JS } from './leafletSource';

/**
 * The OpenStreetMap backup for the Google map. The map page (page.ts) draws everything through a small part of
 * the Google Maps API; this script provides that same part on top of Leaflet, so the line, stations, trains,
 * gates, the rider and the route look the same on both. Not provided: turning the map (heading-up stays
 * north-up). If no tile can be loaded it reports `{type:'error', kind:'tiles'}`. (No backticks in the script.)
 */
export function osmScripts(tileUrl: string): string {
  return `<style>${LEAFLET_CSS}
#m.leaflet-container{font:inherit;line-height:normal;background:var(--mapGround,transparent);isolation:isolate}
.dark .leaflet-tile-pane{filter:invert(1) hue-rotate(180deg) brightness(.92) contrast(.9)}
.ar{position:absolute;width:0;height:0;border:5px solid transparent;border-top:0;border-bottom:8px solid #fff;margin:-4px 0 0 -5px;pointer-events:none}
#osmc{position:fixed;right:6px;bottom:6px;z-index:5;padding:2px 7px;border-radius:999px;background:rgba(255,255,255,.88);color:#22332D;font-size:10px;text-decoration:none}
</style>
<a id="osmc" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">&copy; OpenStreetMap contributors</a>
<script>${LEAFLET_JS.split('</script').join('<\\/script')}</script>
<script>
(function(){
var TILES=${JSON.stringify(tileUrl)};
function opt(o,k,d){return o[k]==null?d:o[k];}

function Map_(el,o){
  var self=this;
  this._ov=new Set();
  var l=this._l=L.map(el,{center:o.center,zoom:o.zoom,minZoom:9,maxZoom:19,zoomSnap:0,zoomControl:false,attributionControl:false,zoomAnimation:false,keyboard:false});
  if(DARK)document.body.classList.add('dark');
  var tiles=L.tileLayer(TILES,{maxZoom:19}),got=0,bad=0,told=false;
  function lost(){if(!got&&!told){told=true;send({type:'error',kind:'tiles'});}}
  tiles.on('tileload',function(){got++;});
  tiles.on('tileerror',function(){if(++bad>=4)lost();});
  tiles.on('load',function(){if(bad)lost();});
  tiles.addTo(l);
  setTimeout(lost,15000);
  this._renderer=L.svg({padding:0.6});
  this._pane=l.createPane('pins');this._pane.style.zIndex=650;
  function redraw(){self._ov.forEach(function(v){v.draw();});}
  l.on('zoom viewreset resize moveend',redraw);
}
Map_.prototype.addListener=function(name,fn){if(name==='zoom_changed')this._l.on('zoom',fn);};
Map_.prototype.getZoom=function(){return this._l.getZoom();};
Map_.prototype.setZoom=function(z){this._l.setZoom(z,{animate:false});};
Map_.prototype.getHeading=function(){return 0;};
Map_.prototype.setHeading=function(){};
Map_.prototype.setTilt=function(){};
Map_.prototype.setCenter=function(c){this._l.setView(c,this._l.getZoom(),{animate:false});};
Map_.prototype.panTo=function(c){this._l.panTo(c);};
Map_.prototype.setOptions=function(o){if(o.center)this._l.setView(o.center,o.zoom==null?this._l.getZoom():o.zoom,{animate:false});};
Map_.prototype.fitBounds=function(b,p){this._l.fitBounds(L.latLngBounds(b.pts),{paddingTopLeft:[p.left,p.top],paddingBottomRight:[p.right,p.bottom],animate:false});};
Map_.prototype.getProjection=function(){var l=this._l;return {
  fromLatLngToPoint:function(q){var p=l.project(q,0);return {x:p.x,y:p.y};},
  fromPointToLatLng:function(p){return l.unproject(L.point(p.x,p.y),0);}
};};

function OverlayView(){}
OverlayView.prototype.setMap=function(m){
  if(this._m===m)return;
  if(this._m){this._m._ov['delete'](this);this.onRemove();}
  this._m=m;
  if(m){m._ov.add(this);this.onAdd();this.draw();}
};
OverlayView.prototype.getPanes=function(){return {overlayMouseTarget:this._m._pane};};
OverlayView.prototype.getProjection=function(){var m=this._m;return m?{fromLatLngToDivPixel:function(q){return m._l.latLngToLayerPoint(q);}}:null;};

/* lines: plain, "ties" (cross dashes), "dots" (walking) and route arrows */
function Polyline(o){
  this.o={};this.line=null;this.arrows=null;this.setOptions(o);
}
Polyline.prototype.get=function(k){return this.o[k];};
Polyline.prototype.setMap=function(m){this.o.map=m;this.draw();};
Polyline.prototype.setOptions=function(o){for(var k in o)this.o[k]=o[k];this.draw();};
Polyline.prototype.draw=function(){
  var o=this.o,m=o.map;
  if(this.arrows){this.arrows.setMap(null);this.arrows=null;}
  if(!m||!o.path){if(this.line){this.line.remove();this.line=null;}return;}
  var ic=o.icons&&o.icons[0],i=ic&&ic.icon,st;
  if(i&&i.path==='circle')st={color:i.fillColor,opacity:1,weight:i.scale*2,dashArray:'0.1 '+parseFloat(ic.repeat),lineCap:'round'};
  else if(i&&i.path!=='arrow'){var w=i.strokeWeight*i.scale;st={color:i.strokeColor,opacity:opt(i,'strokeOpacity',1),weight:Math.abs(parseFloat(i.path.slice(2)))*2*i.scale,dashArray:w+' '+Math.max(1,parseFloat(ic.repeat)-w),lineCap:'butt'};}
  else st={color:o.strokeColor,opacity:opt(o,'strokeOpacity',1),weight:opt(o,'strokeWeight',3),dashArray:null,lineCap:'round'};
  if(!st.color)st.opacity=0;
  if(!this.line)this.line=L.polyline(o.path,{interactive:false,renderer:m._renderer}).addTo(m._l);
  else this.line.setLatLngs(o.path);
  this.line.setStyle(st);
  if(i&&i.path==='arrow'){this.arrows=new Arrows(o.path,parseFloat(ic.repeat)||90);this.arrows.setMap(m);}
};
/* small white triangles along a route, pointing the way of travel */
function Arrows(path,gap){this.path=path;this.gap=gap;this.els=[];}
Arrows.prototype=new OverlayView();
Arrows.prototype.onAdd=function(){};
Arrows.prototype.onRemove=function(){this.els.forEach(function(e){e.remove();});this.els=[];};
Arrows.prototype.draw=function(){
  this.onRemove();
  var m=this._m;if(!m||!m._l._loaded)return;
  var pts=this.path.map(function(q){return m._l.latLngToLayerPoint(q);}),next=this.gap/2,done=0,pane=m._pane;
  for(var k=1;k<pts.length&&this.els.length<80;k++){
    var a=pts[k-1],b=pts[k],len=a.distanceTo(b);
    while(len>0&&done+len>=next&&this.els.length<80){
      var t=(next-done)/len,e=document.createElement('div');e.className='ar';
      e.style.left=(a.x+(b.x-a.x)*t)+'px';e.style.top=(a.y+(b.y-a.y)*t)+'px';
      e.style.transform='rotate('+(Math.atan2(b.x-a.x,a.y-b.y)*180/Math.PI)+'deg)';
      pane.appendChild(e);this.els.push(e);next+=this.gap;
    }
    done+=len;
  }
};

/* the rider's accuracy circle */
function Circle(o){this.o={};this.c=null;this.setOptions(o);}
Circle.prototype.setMap=function(m){this.o.map=m;this.setOptions({});};
Circle.prototype.setOptions=function(o){
  for(var k in o)this.o[k]=o[k];
  var p=this.o;
  if(!p.map||!p.center){if(this.c){this.c.remove();this.c=null;}return;}
  if(!this.c)this.c=L.circle(p.center,{radius:p.radius,stroke:false,fillColor:p.fillColor,fillOpacity:p.fillOpacity,interactive:false,renderer:p.map._renderer}).addTo(p.map._l);
  else{this.c.setLatLng(p.center);this.c.setRadius(p.radius);}
};

window.google={maps:{
  Map:Map_,OverlayView:OverlayView,Polyline:Polyline,Circle:Circle,
  LatLng:function(a,b){this.lat=a;this.lng=b;},
  LatLngBounds:function(){this.pts=[];this.extend=function(q){this.pts.push([q.lat,q.lng]);};},
  event:{addListenerOnce:function(_,name,fn){setTimeout(fn,60);}},
  SymbolPath:{CIRCLE:'circle',FORWARD_CLOSED_ARROW:'arrow'},
  ColorScheme:{},RenderingType:{}
}};
document.getElementById('osmc').addEventListener('click',function(e){if(window.ReactNativeWebView){e.preventDefault();send({type:'copyright'});}});
try{window.__init();}catch(err){send({type:'error',kind:'tiles'});}
})();
</script>`;
}
