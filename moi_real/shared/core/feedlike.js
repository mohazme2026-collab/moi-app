/* shared/core/feedlike.js — ব্যাকগ্রাউন্ড ছবিতে লাইক (Feed Message এর ডেটা)
   যে কেউ অন্য কারও প্রোফাইলের ব্যাকগ্রাউন্ড ছবিতে লাইক দিলে এটা ডাকবেন:
       MOIFeedLike.like(মালিকের_uid)      → লাইক বসে (একজন একবারই; আবার দিলে সময় নতুন হয়)
       MOIFeedLike.unlike(মালিকের_uid)    → লাইক উঠে যায়
       MOIFeedLike.toggle(মালিকের_uid)    → বসানো থাকলে তুলে, না থাকলে বসায়; ফেরত দেয় true/false (এখন লাইক আছে কিনা)
       MOIFeedLike.liked(মালিকের_uid)     → এখন লাইক দেওয়া আছে কিনা (Promise<boolean>)
   ডেটা: Realtime DB  moi-live/feedLikes/<মালিক uid>/<লাইকদাতা uid> = { name, photo, ts }
   মালিকের Chat › ফিড মেসেজ পেজ এটা নিজে থেকে দেখায় (chat/inbox.js, route: shared/core/sync-routes.js) */
(function(){
    'use strict';
    function FB(){ return window.MOIFB; }
    function myUid(){ var u = FB() && FB().auth && FB().auth.currentUser; return u ? u.uid : null; }
    function ref(owner){ return FB().rtdb.ref(FB().LIVE + '/feedLikes/' + owner + '/' + myUid()); }
    function mine(){
        var p = null; try { p = window.MOIAuth && window.MOIAuth.profile; } catch(e){}
        var photo = (p && p.photo) || '';
        if (photo.indexOf('data:') === 0 && photo.length > 2000) photo = '';     /* বড় ডেটা-ছবি রাখা হয় না; দেখানোর সময় প্রোফাইল থেকেই আসে */
        return { name: String((p && p.name) || 'User').slice(0, 40), photo: photo };
    }
    function ok(owner){ return !!(FB() && myUid() && owner && owner !== myUid()); }
    var API = {
        async like(owner){
            if (!ok(owner)) return false;
            var m = mine();
            await ref(owner).set({ name: m.name, photo: m.photo, ts: Date.now() });
            return true;
        },
        async unlike(owner){
            if (!ok(owner)) return false;
            await ref(owner).remove();
            return true;
        },
        async liked(owner){
            if (!ok(owner)) return false;
            var s = await ref(owner).once('value');
            return s.exists();
        },
        async toggle(owner){
            if (!ok(owner)) return false;
            if (await API.liked(owner)){ await API.unlike(owner); return false; }
            await API.like(owner); return true;
        }
    };
    window.MOIFeedLike = API;
})();
