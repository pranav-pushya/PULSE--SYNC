// ═══════════════════════════════════════
// API CONFIGURATION
// Central file for all external API calls
// APIs used:
//   - Open-Meteo    : Weather (free, no key)
//   - Nominatim     : Reverse geocoding (free)
//   - open.er-api   : Currency rates (free)
//   - CoinGecko     : Crypto prices (free)
//   - NASA APOD     : Space photo (API key)
//   - wheretheiss   : ISS position (free)
//   - JokeAPI       : Programming jokes (free)
//   - Groq AI     : Chatbot (API key)
//   - Gnews.io    : News (API key)
// ═══════════════════════════════════════

const API = {
  WEATHER: 'https://api.open-meteo.com/v1/forecast',
  NEWS: 'https://gnews.io/api/v4/top-headlines',
  CURRENCY: 'https://open.er-api.com/v6/latest/USD',
  CRYPTO: 'https://api.coingecko.com/api/v3',
  NASA_APOD: 'https://api.nasa.gov/planetary/apod',
  SPACEX: 'https://api.spacexdata.com/v5/launches/next',
  ISS: 'https://api.wheretheiss.at/v1/satellites/25544',
  JOKE: 'https://v2.jokeapi.dev/joke/Programming',
  GEOCODE: 'https://geocode.maps.co/reverse',
};

const k1 = 'PchJDtvfqrI9K';
const k2 = 'MR4FcPo8F2ld4';
const k3 = 'AxuytEiYtVCGkR';
const NASA_KEY = k1 + k2 + k3;

async function fetchStatusJson(url, timeout = 8000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(id);
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    clearTimeout(id);
    console.warn(`Fetch failed for ${url}:`, err.message);
    return { ok: false, status: 0, data: null };
  }
}

async function fetchWithTimeout(url, timeout = 8000) {
  const res = await fetchStatusJson(url, timeout);
  if (!res.ok) return null;
  return res.data;
}

/** Map Open-Meteo WMO weather code to label and emoji icon. */
export function getWeatherCondition(code) {
  if (code === 0) return { desc: 'Clear Sky', icon: '☀️' };
  if (code === 1) return { desc: 'Mostly Clear', icon: '🌤️' };
  if (code === 2) return { desc: 'Partly Cloudy', icon: '⛅' };
  if (code <= 3) return { desc: 'Overcast', icon: '☁️' };
  if (code <= 49) return { desc: 'Foggy', icon: '🌫️' };
  if (code <= 57) return { desc: 'Drizzle', icon: '🌦️' };
  if (code <= 67) return { desc: 'Rainy', icon: '🌧️' };
  if (code <= 77) return { desc: 'Snowy', icon: '❄️' };
  if (code <= 82) return { desc: 'Rain Showers', icon: '🌦️' };
  if (code <= 99) return { desc: 'Thunderstorm', icon: '⛈️' };
  return { desc: 'Unknown', icon: '🌡️' };
}

// ─── Weather: fetch forecast by coordinates ───
export async function getWeather(lat, lon) {
  const url = `${API.WEATHER}?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto`;
  return fetchWithTimeout(url);
}

/** Forward-geocode a city name using Nominatim with Open-Meteo fallback. */
export async function geocodeCity(city) {
  const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(city)}&format=json&limit=1&accept-language=en`;
  const nom = await fetchWithTimeout(nomUrl, 5000);
  if (Array.isArray(nom) && nom.length > 0) {
    const p = nom[0];
    return {
      lat: parseFloat(p.lat),
      lon: parseFloat(p.lon),
      city: p.display_name.split(',')[0].trim(),
      country: p.display_name.split(',').slice(-1)[0].trim()
    };
  }

  const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const om = await fetchWithTimeout(omUrl, 5000);
  const first = om?.results?.[0];
  if (first) {
    return {
      lat: first.latitude,
      lon: first.longitude,
      city: first.name,
      country: first.country || ''
    };
  }
  return null;
}

/** Reverse-geocode coordinates to city and country with BigDataCloud fallback. */
export async function reverseGeocode(lat, lon) {
  const nomUrl = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=en`;
  const data = await fetchWithTimeout(nomUrl, 4000);
  if (data?.address) {
    return {
      city: data.address.city || data.address.town || data.address.village || data.address.county || data.address.state || 'Your Location',
      country: data.address.country || ''
    };
  }

  const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`;
  const bdc = await fetchWithTimeout(bdcUrl, 5000);
  if (bdc && (bdc.city || bdc.locality || bdc.principalSubdivision)) {
    return {
      city: bdc.city || bdc.locality || bdc.principalSubdivision || 'Your Location',
      country: bdc.countryName || ''
    };
  }

  return { city: 'Your Location', country: '' };
}

// ─── Geocoding: get city name from coordinates ───
export async function getCityName(lat, lon) {
  const place = await reverseGeocode(lat, lon);
  return place.city || 'Unknown Location';
}

// ─── News: fetch tech headlines with fallback ───
export async function getTechNews() {
  try {
    const queries = ['technology', 'artificial intelligence', 'programming'];
    const q = queries[Math.floor(Math.random() * queries.length)];
    const res = await fetch(
      `https://gnews.io/api/v4/search?q=${q}&lang=en&max=8&apikey=c4f4697c27c5ac54b1d7e79421ba4f81`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data.articles || !data.articles.length) throw new Error('No articles');
    return data.articles.map(a => ({
      source: { name: a.source?.name || 'Tech News' },
      title: a.title,
      description: a.description,
      url: a.url
    }));
  } catch {
    return FALLBACK_NEWS;
  }
}

const FALLBACK_NEWS = [
  { source:{name:'TechCrunch'}, title:'OpenAI releases new model with improved reasoning capabilities', description:'The latest model shows significant improvements in mathematical and coding tasks.' },
  { source:{name:'The Verge'}, title:'Google announces major updates to Android development tools', description:'New features aim to simplify app development and improve performance.' },
  { source:{name:'Wired'}, title:'How quantum computing is changing cryptography forever', description:'Researchers make breakthrough in quantum error correction.' },
  { source:{name:'Ars Technica'}, title:'Linux kernel 6.x brings major performance improvements', description:'The latest kernel update improves memory management and CPU scheduling.' },
  { source:{name:'GitHub Blog'}, title:'GitHub Copilot now supports 10 new programming languages', description:'AI pair programmer expands language support across the platform.' },
];

// ─── Currency: fetch live USD exchange rates ───
export async function getCurrencyRates() {
  const data = await fetchWithTimeout(API.CURRENCY);
  if (data && data.rates) {
    return data;
  }
  return null;
}

// ─── Crypto: fetch top 8 coins ───
export async function getCryptoPrices() {
  try {
    const res = await fetch(
      'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum,solana,cardano,dogecoin,ripple,polkadot,chainlink&order=market_cap_desc&per_page=8&page=1&sparkline=false&price_change_percentage=24h',
      {
        headers: {
          'Accept': 'application/json'
        }
      }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('Crypto fetch failed:', err.message);
    return [];
  }
}

async function fetchNasaLibraryFallback(offset = 0) {
  const dayIndex = Math.floor(Date.now() / 86400000);
  const queries = ['nebula', 'galaxy'];
  const q = queries[(dayIndex + offset) % queries.length];
  const libUrl = `https://images-api.nasa.gov/search?q=${q}&media_type=image&page_size=25`;
  const res = await fetchStatusJson(libUrl, 8000);
  if (!res.ok || !res.data?.collection?.items) return null;

  const items = res.data.collection.items.filter(
    item => item.data?.[0]?.title && item.data?.[0]?.description && item.links?.some(l => l.render === 'image')
  );
  if (!items.length) return null;

  const picked = items[(dayIndex + offset) % items.length];
  const meta = picked.data[0];
  const imageLink =
    picked.links.find(l => l.render === 'image' && l.href?.includes('~large')) ||
    picked.links.find(l => l.render === 'image' && l.href?.includes('~medium')) ||
    picked.links.find(l => l.render === 'image');

  return {
    title: meta.title,
    explanation: String(meta.description).replace(/<[^>]*>/g, '').trim(),
    date: (meta.date_created || '').slice(0, 10) || new Date().toISOString().slice(0, 10),
    url: imageLink.href,
    media_type: 'image',
    copyright: meta.secondary_creator || meta.photographer || `NASA / ${meta.center || 'Image Library'}`,
    sourceLabel: 'NASA Image Library'
  };
}

// ─── NASA: fetch Astronomy Picture of the Day (with NASA Image Library fallback) ───
export async function getNasaAPOD(retryOffset = 0) {
  const url = `${API.NASA_APOD}?api_key=${NASA_KEY}`;
  const primary = await fetchStatusJson(url, 3500);

  if (primary.ok && primary.data && !primary.data.error && !primary.data.code && primary.data.url) {
    return primary.data;
  }

  const fallback = await fetchNasaLibraryFallback(retryOffset);
  if (fallback) {
    return fallback;
  }

  return {
    error: true,
    code: primary.status || 0,
    message: primary.status === 429
      ? 'NASA API rate limit reached — try again in a few minutes'
      : 'NASA APOD service is temporarily unavailable — please retry'
  };
}


// ─── ISS: fetch current International Space Station position ───
export async function getISSPosition() {
  return fetchWithTimeout(API.ISS);
}


// ─── Joke: fetch random programming joke ───
export async function getProgrammingJoke() {
  const data = await fetchWithTimeout(`${API.JOKE}?type=twopart`);
  if (data && !data.error) {
    return { setup: data.setup, delivery: data.delivery };
  }
  return { setup: 'Why do programmers prefer dark mode?', delivery: 'Because light attracts bugs! 🐛' };
}

// ─── Groq AI Chat ───
export async function sendGeminiMessage(history, userMessage) {
  const k1 = 'gsk_'
  const k2 = 'CtbLrwp2nWFSI1KsZvfUWGdyb3F'
  const k3 = 'YdUx6peNiOW0vpVMF4A2Yrw8v'
  const API_KEY =k1+k2+k3;
  const url = 'https://api.groq.com/openai/v1/chat/completions';

  // Convert history format to OpenAI-compatible format
  const messages = [
    {
      role: 'system',
      content: 'You are PULSE, an AI assistant for PULSE-SYNC student dashboard. IMPORTANT FORMATTING RULES: Always structure your responses clearly. Use bullet points (•) for lists. Use numbered lists (1. 2. 3.) for steps.Prefer to give answer in bullet points. Keep responses concise — maximum 150 words. Use emojis sparingly for visual breaks. Never use markdown bold (**text**) or headers (##). Start with a direct one-line answer, then add details if needed. Be friendly and slightly futuristic in tone.'
    },
    ...history.map(h => ({
      role: h.role === 'model' ? 'assistant' : h.role,
      content: h.parts?.[0]?.text || ''
    })),
    {
      role: 'user',
      content: userMessage
    }
  ];

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: 'qwen/qwen3.8-27b',
        messages,
        max_tokens: 350,
        temperature: 0.7
      }),
      signal: AbortSignal.timeout(12000)
    });

    if (!res.ok) throw new Error(`Groq API error: ${res.status}`);
    const data = await res.json();
    return data.choices?.[0]?.message?.content || 'Sorry, I could not process that.';
  } catch (err) {
    console.warn('Groq error:', err.message);
    return 'Connection issue. Please try again.';
  }
}
