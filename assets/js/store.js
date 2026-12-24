/* ==========================================================================
   Om Ghar Interior - Firebase Firestore & Storage Data Layer
   Uses Firestore (`portfolio`, `reviews`) + Firebase Storage for media uploads
   Falls back cleanly to seeded defaults if Firestore is empty/unconfigured
   ========================================================================== */

import {
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  query,
  orderBy
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';
import {
  ref,
  uploadBytes,
  getDownloadURL
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-storage.js';
import { db, storage } from './firebase-config.js';

const DEFAULT_PORTFOLIO = [
  {
    id: 'proj-1',
    title: 'Designer Gypsum False Ceiling',
    category: 'False Ceiling',
    description: 'Layered gypsum false ceiling with recessed cove lighting and warm spotlights.',
    imageSrc: 'assets/img/portfolio/proj-false-ceiling.jpg',
    createdAt: 1700000006
  },
  {
    id: 'proj-2',
    title: 'Open-Concept Living & Dining',
    category: 'Living & Dining',
    description: 'Cohesive living and dining lounge with fluted wood paneling and modern furniture.',
    imageSrc: 'assets/img/portfolio/proj-living-dining.jpg',
    createdAt: 1700000005
  },
  {
    id: 'proj-3',
    title: 'Contemporary Master Bedroom',
    category: 'Contemporary Bedrooms',
    description: 'Minimalist bedroom suite with upholstered headboard and integrated wardrobe lighting.',
    imageSrc: 'assets/img/portfolio/proj-master-bedroom.jpg',
    createdAt: 1700000004
  },
  {
    id: 'proj-4',
    title: 'Luxury Modular Kitchen',
    category: 'Modular Kitchen',
    description: 'Matte PU modular cabinetry with quartz countertop and tall pantry units.',
    imageSrc: 'assets/img/portfolio/proj-modular-kitchen.jpg',
    createdAt: 1700000003
  },
  {
    id: 'proj-5',
    title: 'Modern Spa Bathroom',
    category: 'Bathrooms',
    description: 'Large-format stone tiles, backlit vanity mirror, and frameless glass partition.',
    imageSrc: 'assets/img/portfolio/proj-spa-bathroom.jpg',
    createdAt: 1700000002
  },
  {
    id: 'proj-6',
    title: 'Luxury Living & Dining Suite',
    category: 'Living & Dining',
    description: 'Custom seating layout with architectural chandelier and warm ambient finishes.',
    imageSrc: 'assets/img/hero-living-room.jpg',
    createdAt: 1700000001
  }
];

const DEFAULT_REVIEWS = [
  {
    id: 'rev-1',
    type: 'text',
    name: 'Anirban Chatterjee',
    location: 'Salt Lake, Kolkata',
    projectType: '3BHK Turnkey Flat',
    rating: 5,
    quote: 'The quotation matched the final invoice down to the last hinge, and our Salt Lake flat was handed over two days ahead of our move-in date.',
    createdAt: 1700000001
  },
  {
    id: 'rev-2',
    type: 'text',
    name: 'Moumita Sen',
    location: 'Ballygunge, Kolkata',
    projectType: 'Modular Kitchen & Living',
    rating: 5,
    quote: 'Having design, carpentry, electricals, and deep cleaning managed by one team saved us months of coordination stress.',
    createdAt: 1700000002
  },
  {
    id: 'rev-3',
    type: 'text',
    name: 'Debashis Roy',
    location: 'New Town, Kolkata',
    projectType: 'Duplex Residence',
    rating: 5,
    quote: 'Their site supervisor sent weekly progress updates and resolved every Vastu and lighting detail cleanly before handover.',
    createdAt: 1700000003
  }
];

// ==========================================================================
// Local IndexedDB Store (for instant reliable image/video uploads without Auth)
// ==========================================================================
const IDB_NAME = 'omHomeLocalDB';
const IDB_VERSION = 1;
const blobUrlCache = new Map();

function openLocalDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const idb = req.result;
      if (!idb.objectStoreNames.contains('portfolio')) {
        idb.createObjectStore('portfolio', { keyPath: 'id' });
      }
      if (!idb.objectStoreNames.contains('reviews')) {
        idb.createObjectStore('reviews', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetAll(storeName) {
  try {
    const idb = await openLocalDB();
    return await new Promise((resolve, reject) => {
      const tx = idb.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch (_) {
    return [];
  }
}

async function idbPut(storeName, item) {
  const idb = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(storeName, 'readwrite');
    const req = tx.objectStore(storeName).put(item);
    req.onsuccess = () => resolve(item);
    req.onerror = () => reject(req.error);
  });
}

async function idbDelete(storeName, id) {
  const idb = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(storeName, 'readwrite');
    const req = tx.objectStore(storeName).delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Firestore timeout')), ms))
  ]);
}

async function getPortfolio() {
  const localItems = await idbGetAll('portfolio');
  let remoteItems = [];
  try {
    const q = query(collection(db, 'portfolio'), orderBy('createdAt', 'desc'));
    const snap = await withTimeout(getDocs(q), 2000);
    if (!snap.empty) {
      remoteItems = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('Firestore portfolio read fallback:', err.message);
  }
  const base = remoteItems.length ? remoteItems : DEFAULT_PORTFOLIO;
  return [...localItems, ...base].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

async function addPortfolioItem({ title, category, description, imageBlob }) {
  try {
    let imageSrc = '';
    if (imageBlob) {
      const safeName = `${Date.now()}-${imageBlob.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const storageRef = ref(storage, `portfolio/${safeName}`);
      await withTimeout(uploadBytes(storageRef, imageBlob), 4000);
      imageSrc = await withTimeout(getDownloadURL(storageRef), 3000);
    }

    const payload = {
      title,
      category,
      description,
      imageSrc,
      createdAt: Date.now()
    };

    const docRef = await withTimeout(addDoc(collection(db, 'portfolio'), payload), 3000);
    return { id: docRef.id, ...payload };
  } catch (err) {
    console.warn('Cloud portfolio upload unavailable, saving to IndexedDB:', err.message);
    const localItem = {
      id: `local-proj-${Date.now()}`,
      title,
      category,
      description,
      imageBlob: imageBlob || null,
      imageSrc: '',
      createdAt: Date.now(),
      _localOnly: true
    };
    await idbPut('portfolio', localItem);
    return localItem;
  }
}

async function deletePortfolioItem(id) {
  if (String(id).startsWith('local-')) {
    await idbDelete('portfolio', id);
    return;
  }
  await deleteDoc(doc(db, 'portfolio', id));
}

async function getReviews() {
  const localItems = await idbGetAll('reviews');
  let remoteItems = [];
  try {
    const q = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'));
    const snap = await withTimeout(getDocs(q), 2000);
    if (!snap.empty) {
      remoteItems = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('Firestore reviews read fallback:', err.message);
  }
  const base = remoteItems.length ? remoteItems : DEFAULT_REVIEWS;
  return [...localItems, ...base].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

async function addReview({ type, name, location, projectType, rating, quote, videoBlob, videoUrl }) {
  try {
    let finalVideoUrl = videoUrl || '';
    if (type === 'video' && videoBlob) {
      const safeName = `${Date.now()}-${videoBlob.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const storageRef = ref(storage, `reviews/${safeName}`);
      await withTimeout(uploadBytes(storageRef, videoBlob), 6000);
      finalVideoUrl = await withTimeout(getDownloadURL(storageRef), 3000);
    }

    const payload = {
      type,
      name,
      location,
      projectType: projectType || '',
      rating: Number(rating || 5),
      quote: quote || '',
      videoUrl: finalVideoUrl,
      createdAt: Date.now()
    };

    const docRef = await withTimeout(addDoc(collection(db, 'reviews'), payload), 3000);
    return { id: docRef.id, ...payload };
  } catch (err) {
    console.warn('Cloud review upload unavailable, saving to IndexedDB:', err.message);
    const localItem = {
      id: `local-rev-${Date.now()}`,
      type,
      name,
      location,
      projectType: projectType || '',
      rating: Number(rating || 5),
      quote: quote || '',
      videoBlob: type === 'video' ? (videoBlob || null) : null,
      videoUrl: videoUrl || '',
      createdAt: Date.now(),
      _localOnly: true
    };
    await idbPut('reviews', localItem);
    return localItem;
  }
}

async function deleteReview(id) {
  if (String(id).startsWith('local-')) {
    await idbDelete('reviews', id);
    return;
  }
  await deleteDoc(doc(db, 'reviews', id));
}

function resolveMediaUrl(item, blobKey, srcKey) {
  const blob = item?.[blobKey];
  if (blob instanceof Blob) {
    const cacheKey = `${item.id}:${blobKey}`;
    if (!blobUrlCache.has(cacheKey)) {
      blobUrlCache.set(cacheKey, URL.createObjectURL(blob));
    }
    return blobUrlCache.get(cacheKey);
  }
  return item?.[srcKey] || '';
}

function toYouTubeEmbed(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtube.com') && u.searchParams.get('v')) {
      return `https://www.youtube.com/embed/${u.searchParams.get('v')}`;
    }
    if (u.hostname.includes('youtu.be') && u.pathname.length > 1) {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    }
    if (u.hostname.includes('youtube.com') && u.pathname.startsWith('/shorts/')) {
      return `https://www.youtube.com/embed/${u.pathname.split('/')[2]}`;
    }
  } catch (_) {
    return null;
  }
  return null;
}

window.OmGharStore = {
  getPortfolio,
  addPortfolioItem,
  deletePortfolioItem,
  getReviews,
  addReview,
  deleteReview,
  resolveMediaUrl,
  toYouTubeEmbed
};
