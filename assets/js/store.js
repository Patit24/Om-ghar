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

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Firestore timeout')), ms))
  ]);
}

async function getPortfolio() {
  try {
    const q = query(collection(db, 'portfolio'), orderBy('createdAt', 'desc'));
    const snap = await withTimeout(getDocs(q), 2500);
    if (!snap.empty) {
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('Firestore portfolio read fallback:', err.message);
  }
  return [...DEFAULT_PORTFOLIO].sort((a, b) => b.createdAt - a.createdAt);
}

async function addPortfolioItem({ title, category, description, imageBlob }) {
  let imageSrc = '';
  if (imageBlob) {
    const safeName = `${Date.now()}-${imageBlob.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const storageRef = ref(storage, `portfolio/${safeName}`);
    await uploadBytes(storageRef, imageBlob);
    imageSrc = await getDownloadURL(storageRef);
  }

  const payload = {
    title,
    category,
    description,
    imageSrc,
    createdAt: Date.now()
  };

  const docRef = await addDoc(collection(db, 'portfolio'), payload);
  return { id: docRef.id, ...payload };
}

async function deletePortfolioItem(id) {
  await deleteDoc(doc(db, 'portfolio', id));
}

async function getReviews() {
  try {
    const q = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'));
    const snap = await withTimeout(getDocs(q), 2500);
    if (!snap.empty) {
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('Firestore reviews read fallback:', err.message);
  }
  return [...DEFAULT_REVIEWS].sort((a, b) => b.createdAt - a.createdAt);
}

async function addReview({ type, name, location, projectType, rating, quote, videoBlob, videoUrl }) {
  let finalVideoUrl = videoUrl || '';
  if (type === 'video' && videoBlob) {
    const safeName = `${Date.now()}-${videoBlob.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const storageRef = ref(storage, `reviews/${safeName}`);
    await uploadBytes(storageRef, videoBlob);
    finalVideoUrl = await getDownloadURL(storageRef);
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

  const docRef = await addDoc(collection(db, 'reviews'), payload);
  return { id: docRef.id, ...payload };
}

async function deleteReview(id) {
  await deleteDoc(doc(db, 'reviews', id));
}

function resolveMediaUrl(item, _blobKey, srcKey) {
  return item[srcKey] || '';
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
