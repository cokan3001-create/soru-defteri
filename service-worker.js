// Servis çalışanı — "ana ekrana eklenebilir" (PWA) kriterini karşılamak ve
// çevrimdışıyken son görülen sayfayı gösterebilmek için var.
//
// ÖNEMLİ: "network-first" stratejisi kullanılıyor — yani her zaman önce
// ağdan (Netlify'dan) en güncel sürüm çekilmeye çalışılır, sadece ağ
// başarısız olursa (çevrimdışıyken) önbellekteki kopya gösterilir. Bu
// sayede yeni bir deploy attığında kullanıcı bir daha asla eski, önbelleğe
// alınmış bir sürümde takılı kalmaz.
var CACHE_NAME = "soru-defteri-v2-network-first";
var APP_SHELL = ["./index.html"];

self.addEventListener("install", function(event){
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache){
      return cache.addAll(APP_SHELL);
    })
  );
});

self.addEventListener("activate", function(event){
  event.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== CACHE_NAME; }).map(function(k){ return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function(event){
  var url = event.request.url;
  if (url.indexOf("firestore.googleapis.com") !== -1 ||
      url.indexOf("identitytoolkit") !== -1 ||
      url.indexOf("googleapis.com") !== -1 ||
      url.indexOf("gstatic.com") !== -1 ||
      url.indexOf("cdnjs.cloudflare.com") !== -1 ||
      url.indexOf("fonts.googleapis.com") !== -1 ||
      url.indexOf("fonts.gstatic.com") !== -1){
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then(function(networkResponse){
        var cloned = networkResponse.clone();
        caches.open(CACHE_NAME).then(function(cache){ cache.put(event.request, cloned); });
        return networkResponse;
      })
      .catch(function(){
        return caches.match(event.request);
      })
  );
});
