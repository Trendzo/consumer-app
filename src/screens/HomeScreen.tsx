// HOME — Modern Brutalism / ASCII art / monochrome
// Every section has a UNIQUE layout — no two look alike
import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { ScrollView, View, Text, Pressable, Image, StyleSheet, StatusBar, Dimensions, FlatList, RefreshControl, DeviceEventEmitter, Platform, InteractionManager, Modal } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import Animated, { useSharedValue, useAnimatedStyle, useAnimatedScrollHandler, useAnimatedReaction, cancelAnimation, withSpring, withRepeat, interpolate, interpolateColor, withTiming, runOnJS, SharedValue, Easing } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect, useIsFocused } from '@react-navigation/native';
import { C, T, SP, BORDER, rf, HELV} from '../theme/brutal';
import { BrutalButton, CachedImage, CARD, Chip, FadeInUp, OptionSheet, ProductCard, SectionHead, useGenderCurve } from '../components/Brutal';
import { RealIcon, RealIconName, categoryIconName } from '../components/RealIcon';
import { TrendzoLogo } from '../components/TrendzoLogo';
import { useZoom } from '../navigation/ZoomTransition';
import {
  GAMES, HERO_IMG, HERO_IMG_2,
  HER_CATEGORIES, HIM_CATEGORIES, HER_HERO, HIM_HERO,
} from '../data/mockData';
import { ProductGridSkeleton, CatalogError, Shimmer } from '../components/CatalogState';
import type { Product, Category, Brand, Bundle, Occasion } from '../data/mockData';
import { listProducts, listBrands, listBundles, listOccasions, getCollection as fetchCollection } from '../services/catalog';
import { warmCatalog } from '../services/prefetch';
import { useApp } from '../state/AppState';
// ── Home CMS ──────────────────────────────────────────────────────────────────
// Every banner, tile, label and link below used to be a module-level require()/string in this
// file, so changing one meant shipping a build. They now come from `GET /cms/home`, falling
// back to `content/home.content.json` (the same content, bundled) when the backend is
// unreachable or has never been published to.
//
// The LAYOUT is deliberately unchanged: section order still lives in this file's JSX, and
// every component below is the same one it always was. Only the data moved.
import { useCmsRails, useCmsSections } from '../hooks/useCmsContent';
import { openLocationPicker, usePlace, usePlaceCity } from '../state/location';
import { placeLabel } from '../services/geo';
import type { CmsItem, CmsSection } from '../content/types';
import { resolveMedia, resolveVideo, resolveConfigMedia, withSource, useLastNonEmpty, str, num, color, priceCeilingPaise, type MediaSource } from '../content/media';
import HeaderDecor from '../components/HeaderDecor';
import { useFestivalTheme } from '../services/theme';
import { hexAlpha } from '../theme/remoteTheme';
import { openLink } from '../content/links';
import { IMG } from '../services/images';

/** Every section this screen renders, fetched in one payload read. */
const HOME_SECTION_KEYS = [
  'home.hero',
  'home.header',
  'home.marquee',
  'home.explore_grid',
  'home.steals',
  'home.top_stories',
  'home.reels_features',
  'home.reels_previews',
  'home.reels_banner',
  'home.occasion',
  'home.flash_fit',
  'home.try_on',
  'home.footer',
];

// FEATURED CATEGORIES — the horizontal swipeable row only. Local cutout art
// (not the pngimg.com hotlinks the grid below still uses), one set per gender.
const HER_FEATURED_CATEGORIES = [
  { id: 'feat-her-dress', label: 'Dresses',  img: require('../../assets/github-import/women/dress.webp') },
  { id: 'feat-her-ethnic', label: 'Ethnic',   img: require('../../assets/github-import/women/ethenic.webp') },
  { id: 'feat-her-glasses', label: 'Eyewear', img: require('../../assets/github-import/women/glasses.webp') },
  { id: 'feat-her-heels', label: 'Heels',     img: require('../../assets/github-import/women/heels.webp') },
  { id: 'feat-her-jwellery', label: 'Jewelry', img: require('../../assets/github-import/women/jwellery.webp') },
  { id: 'feat-her-pants', label: 'Pants',     img: require('../../assets/github-import/women/pants.webp') },
  { id: 'feat-her-skirts', label: 'Skirts',   img: require('../../assets/github-import/women/skirts.webp') },
  { id: 'feat-her-top', label: 'Tops',        img: require('../../assets/github-import/women/top.webp') },
];
const HIM_FEATURED_CATEGORIES = [
  { id: 'feat-him-cap', label: 'Caps',       img: require('../../assets/github-import/men/cap.webp') },
  { id: 'feat-him-jackets', label: 'Jackets', img: require('../../assets/github-import/men/jackets.webp') },
  { id: 'feat-him-jeans', label: 'Jeans',     img: require('../../assets/github-import/men/jeans.webp') },
  { id: 'feat-him-shirt', label: 'Shirts',    img: require('../../assets/github-import/men/shirt.webp') },
  { id: 'feat-him-shoes', label: 'Shoes',     img: require('../../assets/github-import/men/shoes.webp') },
  { id: 'feat-him-short', label: 'Shorts',    img: require('../../assets/github-import/men/short.webp') },
  { id: 'feat-him-tshirt', label: 'Tees',     img: require('../../assets/github-import/men/tshirt.webp') },
  { id: 'feat-him-watchs', label: 'Watches',  img: require('../../assets/github-import/men/watchs.webp') },
];
// ALL = a genuine mix — interleave her/him (her, him, her, him…) so the ALL
// tab looks distinct from WOMEN (which used to be the first half of a plain
// concat) instead of "showing the same only".
const ALL_FEATURED_CATEGORIES = (() => {
  const out: typeof HER_FEATURED_CATEGORIES = [];
  const n = Math.max(HER_FEATURED_CATEGORIES.length, HIM_FEATURED_CATEGORIES.length);
  for (let i = 0; i < n; i++) {
    if (HER_FEATURED_CATEGORIES[i]) out.push(HER_FEATURED_CATEGORIES[i]);
    if (HIM_FEATURED_CATEGORIES[i]) out.push(HIM_FEATURED_CATEGORIES[i]);
  }
  return out;
})();

// STEALS, TOP STORIES, CATEGORIES TO EXPLORE and SHOP BY OCCASION were eight hardcoded arrays
// here (HER_/HIM_ pairs of `{ id, label, img: require(...) }`). They are CMS sections now —
// `home.steals`, `home.top_stories`, `home.explore_grid`, `home.occasion` — and the identical
// content still ships in content/home.content.json as the offline fallback.
const EX_GAP = SP.s;

const { width: W } = Dimensions.get('window');
/** Rows fetched per Explore page. Also the end-of-data probe: a shorter response
 *  than this means the catalog is exhausted for that gender. */
const EXPLORE_PAGE_SIZE = 20;

// Hoisted styles. Anything passed to a React.memo'd component (ProductCard,
// StyleTile) MUST come from here rather than an inline object literal, or the
// memo sees a new prop identity on every render and can never skip one.
const styles = StyleSheet.create({
  exploreCard: { width: CARD.w, marginBottom: SP.s },
});
// Featured Categories tile sizing — solved so exactly 4 tiles are fully
// visible before scrolling, with a sliver of the 5th peeking at the edge as
// a "swipe for more" affordance.
const FEATURED_TILE_PAD = SP.l; // matches the SP.l edge padding every other section uses
// Pixel-block underline for the shop-by tabs (same square-pixel language as the
// splash). N squares that slide under the active tab and re-form one by one.
const IND_N = 5;
const IND_PX = 5;
const IND_GAP = 3;
const IND_W = IND_N * IND_PX + (IND_N - 1) * IND_GAP;
const CAT_ORDER = ['all', 'men', 'women'] as const;
const FEATURED_TILE_GAP = SP.s;
const FEATURED_TILE_W = (W - FEATURED_TILE_PAD * 2 - FEATURED_TILE_GAP * 4) / 5.1;
// Steals bento grid — one tall hero tile + a stacked pair beside it, all the
// same fixed 2-column width so the grid never depends on image aspect ratio.
const STEAL_GAP = SP.s;
const STEAL_COL_W = (W - SP.l * 2 - STEAL_GAP) / 2;
const STEAL_SMALL_H = STEAL_COL_W * 0.95;
const STEAL_BIG_H = STEAL_SMALL_H * 2 + STEAL_GAP;
// Explore Reels poster row — roughly 2.3 cards visible so the next one peeks.
const REEL_TILE_PAD = SP.l;
const REEL_TILE_GAP = SP.s;
const REEL_TILE_W = (W - REEL_TILE_PAD * 2 - REEL_TILE_GAP * 2) / 2.3;
const REEL_TILE_H = REEL_TILE_W * 1.5;
// Shop-by-Occasion card row — ~2.6 cards visible so the next one peeks.
const OCC_CARD_PAD = SP.l;
const OCC_CARD_GAP = SP.s;
// Same footprint as a product card — ~2 per screen with a sliver of the next.
const OCC_CARD_W = (W - OCC_CARD_PAD * 2 - OCC_CARD_GAP) / 2.15;
const OCC_CARD_H = Math.round(OCC_CARD_W * 1.42);
// Height of the SHOP BY OCCASION section — matches bg.png's 4:5 aspect at full
// width, so the campaign models fill the frame with the empty lower area free
// for the product cards to sit on.
const OCC_SECTION_H = Math.round(W * 1.42);
// Text shadow for the header/search overlay now sitting on top of the hero
// photo — keeps white text legible over whatever part of the image is behind it.
const HERO_SHADOW = { textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 } as const;

// There is deliberately NO keyed "entrance" wrapper around the gendered sections any more.
//
// A key change REMOUNTS the subtree, and a remounted <ExpoImage> renders empty for at least one
// frame — on Android CachedImage runs with transition={0} and no recyclingKey for bundled art, so
// there is nothing to cover that frame. Wrapping four sections in a gender-keyed animator
// therefore blanked half the page on every flip regardless of what was animated, which is the
// blink. Opacity was never the cause; the remount was.
//
// The flip's motion now comes from things that animate WITHOUT unmounting: the category tiles
// crossfade both rails on a conveyor driven by curveProgress (ExploreCard), and everything else
// swaps its source in place, which expo-image does instantly from the memory cache.
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);
const AnimatedFlatList = Animated.createAnimatedComponent(FlatList);


export default function HomeScreen() {
  const nav = useNavigation<any>();
  // Search opens as its own page sliding down from the top — no more
  // measure-the-bar morph (removed from both the hero and floating bars).
  const heroSearchRef = useRef<any>(null);
  const floatSearchRef = useRef<any>(null);
  const openSearch = (_r?: React.RefObject<any>) => nav.navigate('Search');
  const insets = useSafeAreaInsets();
  const { gender, curveProgress, showConfirm, tabBarOffset, requireAuth } = useApp();
  // Where the shopper is. Drives the header line and the CMS city filter — city-targeted rails
  // were shipped with the payload but nothing ever told the server which city to filter for.
  const place = usePlace();
  const city = usePlaceCity();
  // All thirteen home sections from ONE cached payload read.
  //
  // `cmsStatus === 'loading'` means nothing has been confirmed yet — first launch, before any
  // snapshot has ever been persisted. Every CMS-driven block below is gated on it, because the
  // alternative (render the bundled copy, then swap) flashes a different banner a second into
  // every cold start. The catalog-driven Explore More grid is NOT gated: it has its own fetch
  // and its own loading state.
  const { sections: cms, status: cmsStatus, gender: cmsGender } = useCmsSections(HOME_SECTION_KEYS, gender, city);
  const cmsLoading = cmsStatus === 'loading';
  /**
   * Both rails of the trending-category section, for the tile crossfade.
   *
   * Only that one section is asked for — pulling every key twice would double the filter work for
   * sections that cannot animate anyway. `bothWarm` is false until the other rail's payload has
   * been prefetched, and the grid falls back to an instant swap for that window.
   */
  const exploreRails = useCmsRails(['home.explore_grid'], gender, city);
  const heroSection = cms['home.hero']!;
  const headerSection = cms['home.header']!;
  const marqueeSection = cms['home.marquee']!;
  const exploreSection = cms['home.explore_grid']!;
  const stealsSection = cms['home.steals']!;
  const storiesSection = cms['home.top_stories']!;
  const occasionSection = cms['home.occasion']!;
  const flashFitSection = cms['home.flash_fit']!;
  const tryOnSection = cms['home.try_on']!;
  const footerSection = cms['home.footer']!;
  // ── Festival theme chrome ────────────────────────────────────────────
  // useFestivalTheme() subscribes this screen, so applying/expiring a theme
  // repaints the header live. `headerInk` is the one foreground color for
  // everything in the hero header; un-themed it is the shipped white-on-photo.
  const festival = useFestivalTheme();
  const festivalHeader = festival?.chrome.header;
  const themedHeader = !!festivalHeader && festivalHeader.kind !== 'default';
  const headerInk = themedHeader && festivalHeader ? festivalHeader.ink : '#fff';
  // One placeholder for BOTH search bars — the floating copy used to hardcode
  // its own string and drift from the CMS-driven hero one.
  const searchPlaceholder =
    festival?.copy.searchPlaceholder ?? str(headerSection.config, 'searchPlaceholder', 'Search 60-min drops...');
  const [headerH, setHeaderH] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  // Live catalog from the backend, cached PER GENDER. A missing slice = not
  // loaded yet or the fetch failed; the selectors below fall back to the mock
  // arrays so the home is never blank (the backend is a free tier that
  // cold-starts slowly). Caching both genders is what makes the HER↔HIM slide
  // swap content INSTANTLY — before, the old gender's API data stayed on
  // screen until a slow refetch landed, so the category boxes looked frozen.
  // `exhausted` = the backend has no more products for this gender. Without it the
  // Explore feed looped the same page forever (see exploreVisible below).
  type GenderSlice = { categories?: Category[]; products?: Product[]; bundles?: Bundle[]; occasions?: Occasion[]; exhausted?: boolean; productsFailed?: boolean };
  const [apiCache, setApiCache] = useState<{ her: GenderSlice; him: GenderSlice; brands?: Brand[] }>({ her: {}, him: {} });
  // Which set the featured-categories row shows — independent of the page's
  // gender slice. ALL merges women + men.
  const [catFilter, setCatFilter] = useState<'all' | 'women' | 'men'>('all');
  // Measured width of the tabs row — used to slide the pixel underline under
  // whichever tab is active.
  const [tabsRowW, setTabsRowW] = useState(0);
  // Previous active-tab index, so the pixel underline can lead its trail from
  // the correct edge (rightmost dot first when moving right, leftmost first
  // when moving left) and read the same in both directions.
  const catIdxRef = useRef(CAT_ORDER.indexOf('all'));
  useEffect(() => { catIdxRef.current = CAT_ORDER.indexOf(catFilter); }, [catFilter]);

  // Armed on the FIRST focus of the Home tab: on a guest launch the Login
  // modal covers the tabs, HomeTab is not focused, and neither the catalog
  // fetch nor the image warm-up runs behind it. First focus also kicks the
  // deferred two-wave image prefetch (moved out of AppProvider).
  const [homeArmed, setHomeArmed] = useState(false);
  useFocusEffect(useCallback(() => {
    if (homeArmed) return;
    const arm = () => { setHomeArmed(true); warmCatalog(gender); };
    const task = InteractionManager.runAfterInteractions(arm);
    // FAILSAFE — this flag gates the catalog fetch. Starved, Home shows its
    // chrome with empty rails and never asks the backend for anything, so the
    // page looks loaded but dead. Same reasoning as tailMounted below.
    const failsafe = setTimeout(arm, 1500);
    return () => { task.cancel(); clearTimeout(failsafe); };
  }, [homeArmed, gender]));

  // Returning to Home (e.g. popping back from Search / a category) always
  // re-reveals the floating tab bar, and locks the scroll-driven toggle for a
  // beat so a settling scroll event can't hide it again (the flicker).
  useFocusEffect(useCallback(() => {
    tabScrollLock.value = true;
    tabBarOffset.value = withTiming(0, { duration: 200 });
    const t = setTimeout(() => { tabScrollLock.value = false; }, 700);
    return () => clearTimeout(t);
  }, []));

  // Refetch the whole home catalog when HER/HIM flips or the user pulls to
  // refresh. Each slice lands independently into the per-gender cache so one
  // slow/failed endpoint doesn't blank the others; failures (or empty results)
  // leave the slice untouched → mock fallback.
  // GUARDED: a flip to a gender whose slice is already cached and fresh
  // (<5 min) does ZERO network — a HER↔HIM↔HER round trip used to fire 15
  // requests for data already on screen. Pull-to-refresh always forces.
  const apiCacheRef = useRef(apiCache);
  // Assigned during RENDER, not in an effect: the Explore pager reads this ref to
  // compute its next offset, and an effect-synced ref would still hold the
  // pre-append value on the very next scroll tick — appending the same page twice.
  apiCacheRef.current = apiCache;
  const fetchedAt = useRef<{ her?: number; him?: number }>({});
  /** Pending other-rail warm-up, cancelled if the effect re-runs before it fires. */
  const warmTaskRef = useRef<{ cancel: () => void } | null>(null);
  const lastReloadKey = useRef(0);
  useEffect(() => {
    if (!homeArmed) return;
    const g = gender;
    const forced = reloadKey !== lastReloadKey.current;
    lastReloadKey.current = reloadKey;
    const slice = apiCacheRef.current[g];
    const hasCache = !!(slice.categories || slice.products);
    const age = Date.now() - (fetchedAt.current[g] ?? 0);
    if (!forced && hasCache && age < 5 * 60_000) { setRefreshing(false); return; }
    fetchedAt.current[g] = Date.now();
    let cancelled = false;
    const put = (patch: GenderSlice) =>
      setApiCache((prev) => ({ ...prev, [g]: { ...prev[g], ...patch } }));
    void Promise.allSettled([
      // First Explore page. MUST match EXPLORE_PAGE_SIZE — the pager uses
      // products.length as its offset, so a different first page would skip or
      // repeat rows at the seam.
      listProducts({ gender: g, limit: EXPLORE_PAGE_SIZE }).then((v) => {
        // Resets the pager: a refresh replaces the accumulated list with page 1,
        // so a previously-set exhausted flag must clear or paging stays dead.
        //
        // Stores an EMPTY result too. It used to skip the write when `v.length`
        // was 0, which was harmless while an empty slice fell back to the demo
        // catalogue but now leaves the feed on its skeleton forever. Empty is a
        // real answer and has to be recorded as one.
        if (!cancelled) put({ products: v, exhausted: v.length < EXPLORE_PAGE_SIZE, productsFailed: false });
      }).catch(() => {
        // Offline / server error. Distinct from "no products": the feed offers a
        // retry instead of claiming the store is empty.
        if (!cancelled) put({ productsFailed: true });
      }),
      listBrands().then((v) => { if (!cancelled && v.length) setApiCache((prev) => ({ ...prev, brands: v })); }),
      listBundles(g).then((v) => { if (!cancelled && v.length) put({ bundles: v }); }),
      listOccasions(g).then((v) => { if (!cancelled && v.length) put({ occasions: v }); }),
    ]).then(() => {
      if (cancelled) return;
      setRefreshing(false);

      /**
       * Warm the OTHER rail's first page.
       *
       * Without this the first HER↔HIM flip of a session finds no products cached, so the feed
       * swaps a full grid for a 4-card skeleton — a large, sudden height drop that yanks the
       * page under the user's thumb. The per-gender cache already exists to make the flip
       * instant; it just was not being filled until the user asked for it.
       *
       * Only the first page: the pager fills the rest on demand, and `exhausted` is derived the
       * same way as the visible rail so paging still terminates correctly. Writes to the other
       * gender's slice cannot disturb what is on screen.
       */
      const other: 'her' | 'him' = g === 'her' ? 'him' : 'her';
      if (apiCacheRef.current[other].products) return;
      // AFTER interactions. This lands a setApiCache a second or two post-paint, and HomeScreen
      // stays mounted under the PDP (no freezeOnBlur), so an un-deferred write can re-render a
      // ~2,700-line tree in the middle of a zoom or a flip and drop frames. Same guard the
      // catalog warm-up and `tailMounted` already use.
      const warmTask = InteractionManager.runAfterInteractions(() => {
      listProducts({ gender: other, limit: EXPLORE_PAGE_SIZE })
        .then((v) => {
          if (cancelled) return;
          // Stamped so flipping does not immediately refetch what was just warmed.
          fetchedAt.current[other] = Date.now();
          setApiCache((prev) =>
            prev[other].products
              ? prev
              : {
                  ...prev,
                  [other]: {
                    ...prev[other],
                    products: v,
                    exhausted: v.length < EXPLORE_PAGE_SIZE,
                    productsFailed: false,
                  },
                },
          );
        })
        .catch(() => {
          /* the flip will fetch it properly; this is only a head start */
        });
      });
      warmTaskRef.current = warmTask;
    });
    return () => {
      cancelled = true;
      warmTaskRef.current?.cancel();
    };
  }, [gender, reloadKey, homeArmed]);

  // Gender-specific data — backend cache when available, else the mock arrays.
  // Categories are ALWAYS the local PNG sets (no backend/CDN fetch) so both
  // the featured strip and the vibe grid can crossfade HIM↔HER live while the
  // gender bar is being dragged.
  const herCategories = HER_CATEGORIES;
  const himCategories = HIM_CATEGORIES;
  const activeSlice = apiCache[gender];
  /**
   * The Explore feed is whatever the backend returned — nothing else.
   *
   * It used to fall back to EXPLORE_PRODUCTS: 24 rows cloned from the eight
   * bundled demo products, re-idded `exp-<i>-p3`. Those tiles opened a fully
   * priced product page for an item with no listing behind it, which is also
   * why try-on refused them. `undefined` here now means "still loading" and an
   * empty array means "the store has nothing on this rail", and the render
   * below tells those two apart.
   *
   * (activeProducts / activeBundles / activeOccasions / activeBrands lived here
   * too, purely to hold the mock fallbacks. Nothing read them — the rails they
   * were written for render from local editorial art — so they are gone.)
   */
  const exploreProducts = activeSlice.products;
  const exploreFailed = !!activeSlice.productsFailed;
  const exploreLoading = exploreProducts === undefined && !exploreFailed;
  const activeHero = gender === 'her' ? HER_HERO : HIM_HERO;
  const brandPage = useRef(0);
  const brandRef = useRef<FlatList>(null);
  const scrollRef = useRef<ScrollView>(null);
  // Gender → curvature: HIM = 0 (sharp brutalist), HER = 1 (rounded/soft).
  // curveProgress lives in AppState so the GenderSwitch drag can drive it
  // and every component in the app stays in sync during the gesture.
  // Smoothly round the page as the HIM/HER bar slides — borderRadius tracks curveProgress
  // live so cards/boxes curve in real time during the drag.
  // Sharp cards — no corner radius anywhere.
  const curveStyle = useAnimatedStyle(() => ({ borderRadius: 0 }));
  const curveSmStyle = useAnimatedStyle(() => ({ borderRadius: 0 }));
  // Featured Categories pin: the row stays a NORMAL in-flow child pinned by
  // native stickyHeaderIndices — no scroll-linked transform, so it scrolls in
  // perfect lockstep with the page (a synced overlay lags native scroll by a
  // frame on Android → visible jitter). The outer sticky wrapper is 100%
  // static styles (safe-area padding + white bg fixed, always-on) because
  // Reanimated-driven styles on the exact node stickyHeaderIndices manages
  // don't reliably apply on Android (confirmed: animated backgroundColor and
  // animated padding both silently no-op'd there). All animation instead
  // targets a plain, non-sticky child ONE level in — a single scale transform
  // on the whole row (not per-tile) so there's only one animated style
  // computation total, not two per tile. pinP is a one-shot 220ms timing that
  // fires only at the dock/undock instant, never during scroll itself.
  const catSectionY = useSharedValue(999999);
  const pinP = useSharedValue(0);
  const wasPinned = useSharedValue(false);
  const lastScrollY = useSharedValue(0);
  // Home stays mounted when another tab is on screen (no freezeOnBlur), so
  // anything holding a scarce resource — video decoders — must pause on blur
  // itself. See ReelsForYouSection.
  const homeFocused = useIsFocused();
  // Floating top search bar: hidden while scrolling, and revealed (sliding down
  // from the top) only once the user has scrolled PAST the hero/banner and comes
  // to a stop. 0 = hidden, 1 = shown.
  const floatSearch = useSharedValue(0);
  const [floatSearchOn, setFloatSearchOn] = useState(false);
  // Reveal only after the banner section has scrolled away.
  const SEARCH_REVEAL_Y = BANNER_H - 120;
  const floatSearchStyle = useAnimatedStyle(() => ({
    opacity: floatSearch.value,
    transform: [{ translateY: interpolate(floatSearch.value, [0, 1], [-24, 0]) }],
  }));
  // HARD INVARIANT (both platforms): the white bar can NEVER be visible over the
  // hero — the hero already carries its own frosted search bar, so two stacked
  // search bars was the bug. Every reveal below is edge-driven (timers hung off
  // drag / momentum / focus events), which silently misses any path that moves
  // the page without firing those: double-tap scroll-to-top, a pull-to-refresh
  // settling back, a lazy section mounting and shifting offsets under it. Those
  // left the bar stranded on the hero. This reaction is LEVEL-driven off the
  // scroll offset itself, so it corrects all of them, including ones not yet
  // written. Fires only on the transition, so it costs one re-render per entry.
  useAnimatedReaction(
    () => lastScrollY.value <= SEARCH_REVEAL_Y,
    (onHero, wasOnHero) => {
      if (onHero && onHero !== wasOnHero) {
        floatSearch.value = withTiming(0, { duration: 140 });
        runOnJS(setFloatSearchOn)(false);
      }
    },
  );
  // While TRUE, scroll events don't touch the tab bar. Set for a short window
  // right after Home regains focus (returning from Search / a pushed screen)
  // so a settling scroll event can't fire a spurious hide → the "shows, hides,
  // shows" flicker. lastScrollY still tracks so dy is fresh when the lock lifts.
  const tabScrollLock = useSharedValue(false);
  const onHomeScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      const y = e.contentOffset.y;
      // Hide the floating tab bar on scroll-down, reveal on scroll-up / at top.
      const dy = y - lastScrollY.value;
      if (!tabScrollLock.value) {
        if (y <= 4) tabBarOffset.value = withTiming(0, { duration: 200 });
        else if (dy > 8) tabBarOffset.value = withTiming(1, { duration: 220 });
        else if (dy < -8) tabBarOffset.value = withTiming(0, { duration: 200 });
      }
      lastScrollY.value = y;

      const nowPinned = y >= catSectionY.value - 1;
      if (nowPinned !== wasPinned.value) {
        wasPinned.value = nowPinned;
        pinP.value = withTiming(nowPinned ? 1 : 0, { duration: 220 });
        // No runOnJS here any more. setCatPinned lived in THIS handler and its
        // only consumer was the StatusBar style — but the setState re-rendered
        // the whole 3000-line HomeScreen at exactly the Category→Steals scroll
        // boundary, which was the hero's boundary jitter. The status bar now
        // flips inside its own tiny component (HomeStatusBarFlip below).
      }
    },
  });
  // Top viewport fade — hidden over the hero (it has its own black scrim);
  // fades in once the hero banner scrolls away.
  const topFadeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(lastScrollY.value, [BANNER_H - 220, BANNER_H - 60], [0, 1], 'clamp'),
  }));
  const featuredRowH = useSharedValue(0);
  // Categories row no longer shrinks on scroll — it stays at full size (was a
  // scroll-linked scale transform tied to pinP).
  const featuredScaleStyle = useAnimatedStyle(() => ({}));
  // Collapsible top header (brand + ETA headline + address): it now scrolls away
  // NATIVELY (it's the first child of the ScrollView) while the search + quick-cats
  // row below it is a native stickyHeaderIndices header that pins to the top. No
  // Reanimated transform is driven off the scroll offset any more, so the header
  // can't lag the native scroll by a frame — which is what made the old
  // transform-collapse jitter on Android until it clamped. See the JSX below.
  // Fades out brutalist ASCII corner marks when curves are active
  // Gap / spacing for connected tile groups — tiles separate slightly in HER mode.
  // These are LAYOUT properties: animating them per-frame off the live drag forces a
  // full Yoga relayout every frame and makes the drag jitter. The spacing delta is
  // tiny (6–10px), so drive it off the committed `gender` instead — it settles at the
  // snap alongside the crossfade, while the GPU-cheap styles (radius/opacity/transform)
  // keep tracking the drag live for smoothness.
  const miniGapStyle = { gap: gender === 'her' ? 6 : 0 };
  const rowGapStyle = { gap: gender === 'her' ? 8 : 0 };
  const flashColStyle = { marginBottom: gender === 'her' ? 10 : 0 };

  // Hero banner — HIM sits beneath; the HER poster wipes IN from the left as the
  // bar drags toward HER. Pure transform (translateX) → GPU-only, no per-frame
  // layout. At progress 0 the HER poster sits fully off the left edge (only HIM
  // shows); at 1 it has slid fully across the box and covers it. The box already
  // has overflow:hidden, so the off-screen part is clipped.
  const HERO_W = W - SP.l * 2;
  // Shared hero headline style — identical for the HIM and HER posters so the text
  // sits in the same spot on each. The HIM headline lives on the base layer; the HER
  // headline lives INSIDE the sliding HER poster, so it rides in with the image and
  // physically covers the HIM headline as the poster sweeps across.
  const heroHeadline = {
    position: 'absolute' as const,
    left: 18,
    bottom: 96,
    fontFamily: 'Inter_900Black' as const,
    fontSize: rf(60),
    color: '#FFFFFF',
    lineHeight: rf(58),
    letterSpacing: -2.5,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 0,
  };

  // Play & Win opens by sliding the rest of the feed DOWN via a GPU transform (translateY)
  // — no height change, no reflow, no lag. `playExpand` 0→1 drives both the card fan and
  // this push-down, so they stay perfectly in sync.
  const playExpand = useSharedValue(0);
  const feedPushStyle = useAnimatedStyle(() => ({ transform: [{ translateY: playExpand.value * (OPEN_PH - CLOSED_PH) }] }));
  // Content-y of the feedPush container — LazySections inside it measure y
  // relative to IT, not the scroll content, so they add this base. The translateY
  // transform above doesn't affect layout, so onLayout y stays valid.
  const feedBaseY = useSharedValue(0);

  // ─── EXPLORE MORE state — infinite scroll + filters ───
  const [exploreFilter, setExploreFilter] = useState<'ALL' | 'Tops' | 'Bottomwear' | 'Footwear' | 'Accessories' | 'Dresses'>('ALL');
  const [exploreSort, setExploreSort] = useState<'Popular' | 'Price: Low to High' | 'Price: High to Low' | 'Rating' | 'Biggest Discount'>('Popular');
  const [filterSheet, setFilterSheet] = useState(false);
  const [sortSheet, setSortSheet] = useState(false);

  // Filter → sort → page, computed once per real input change instead of on
  // every render of a 2,300-line screen.
  const exploreSorted = useMemo(() => {
    const list = (exploreProducts ?? []).filter((p) => exploreFilter === 'ALL' || p.category === exploreFilter);
    const arr = [...list]; // 'Popular' keeps the natural order
    if (exploreSort === 'Price: Low to High') arr.sort((a, b) => a.price - b.price);
    else if (exploreSort === 'Price: High to Low') arr.sort((a, b) => b.price - a.price);
    else if (exploreSort === 'Rating') arr.sort((a, b) => b.rating - a.rating);
    else if (exploreSort === 'Biggest Discount') arr.sort((a, b) => (1 - b.price / b.original) - (1 - a.price / a.original));
    return arr;
  }, [exploreProducts, exploreFilter, exploreSort]);
  const exploreMatchCount = exploreSorted.length;
  // Everything fetched so far, in order. No repetition, no artificial cap — the
  // list simply ends when the catalog does.
  const exploreVisible = exploreSorted;
  /**
   * Hold the previous grid while a new rail loads.
   *
   * Swapping 20+ cards for a 4-card skeleton is a large, sudden height drop — it is what threw the
   * feed up into view on a cold flip. Held items keep the height, so there is nothing to jump.
   * A ref, not state: an extra setState here re-renders the biggest component in the app and can
   * land mid-transition.
   */
  const renderedExplore = useLastNonEmpty(exploreVisible);
  const showingHeldExplore = renderedExplore !== exploreVisible;
  const exploreExhausted = !!activeSlice.exhausted || !activeSlice.products;
  // Paged feed — bump the page when a scroll gesture ends near the bottom.
  //
  // Two things were wrong here. It was wired to BOTH onScrollEndDrag and
  // onMomentumScrollEnd, so one flick added two pages. And it had no ceiling:
  // nothing here is virtualised and nothing is ever unmounted, so page 20 meant
  // 120 permanently-mounted cards — and since the source array holds only 24
  // items and is repeated modulo, every one of them past the first 24 was a
  // duplicate. Memory grew and never came back down.
  const maybeLoadMoreExplore = (e: any) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    if (contentSize.height - (contentOffset.y + layoutMeasurement.height) >= 800) return;
    loadMoreExplore();
  };

  /**
   * Fetch the NEXT page of products and append.
   *
   * The feed used to be `Array.from({length: page*6}, (_, i) => sorted[i % sorted.length])`
   * — an explicit modulo repeat over a single 20-item fetch, so scrolling past
   * the first screen showed the same products again and again and the list never
   * ended. Now it pages against the backend and stops when a short page comes
   * back, which is the only reliable end-of-data signal offset paging gives.
   */
  const loadingMoreRef = useRef(false);
  const loadMoreExplore = useCallback(() => {
    const g = gender;
    const slice = apiCacheRef.current[g];
    // Nothing loaded yet (offline / still fetching), or we already hit the end.
    if (!slice.products || slice.exhausted || loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    const offset = slice.products.length;
    listProducts({ gender: g, limit: EXPLORE_PAGE_SIZE, offset })
      .then((next) => {
        setApiCache((prev) => {
          const cur = prev[g].products ?? [];
          // De-dup by id: a concurrent refresh can overlap the window.
          const seen = new Set(cur.map((x) => x.id));
          const fresh = next.filter((x) => !seen.has(x.id));
          return {
            ...prev,
            [g]: {
              ...prev[g],
              products: fresh.length ? [...cur, ...fresh] : cur,
              // A short page means the catalog is done for this gender.
              exhausted: next.length < EXPLORE_PAGE_SIZE,
            },
          };
        });
      })
      .catch(() => { /* leave what we have; the user can pull to refresh */ })
      .finally(() => { loadingMoreRef.current = false; });
  }, [gender]);

  // PERF: while the page is actively scrolling, background animations (the
  // brand banner's auto-rotate) hold still so they don't compete for frames.
  // Refs only — no re-renders, no behavior change when the page is idle.
  const scrollingRef = useRef(false);
  const scrollResumeT = useRef<any>(null);
  const markScrollStart = () => {
    scrollingRef.current = true;
    // Hide the floating search bar the moment scrolling starts (visual only —
    // the state flip is DEFERRED so it can't re-render the whole screen on the
    // first frame of every drag, which read as a jerk at scroll start).
    floatSearch.value = withTiming(0, { duration: 140 });
    if (floatSearchOn) InteractionManager.runAfterInteractions(() => setFloatSearchOn(false));
    if (scrollResumeT.current) clearTimeout(scrollResumeT.current);
    if (menuRevealT.current) clearTimeout(menuRevealT.current);
  };
  const menuRevealT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const markScrollStop = (delay: number) => {
    if (scrollResumeT.current) clearTimeout(scrollResumeT.current);
    scrollResumeT.current = setTimeout(() => { scrollingRef.current = false; }, delay);
    // Menu (tab bar) + header (floating search) return TOGETHER the instant
    // scrolling stops — one shared fast timer with matching smooth timing, so
    // they animate in as a single motion (cancelled if momentum keeps scrolling).
    if (menuRevealT.current) clearTimeout(menuRevealT.current);
    menuRevealT.current = setTimeout(() => {
      // Never reveal while a screen is stacked over Home (category zoom etc.)
      if (!nav.isFocused()) return;
      const past = lastScrollY.value > SEARCH_REVEAL_Y;
      tabBarOffset.value = withTiming(0, { duration: 200 });
      floatSearch.value = withTiming(past ? 1 : 0, { duration: 200 });
      setFloatSearchOn(past);
    }, 80);
  };

  // Floating search vs covering screens (CategoryZoom etc.): the bar slides
  // AWAY the moment another screen opens over Home — so the zoom flight never
  // shares the frame with it — and slides back in when Home regains focus.
  useEffect(() => {
    const onBlur = nav.addListener('blur', () => {
      // Kill ANY pending reveal timers — a scroll-idle reveal (or the 2s
      // focus reveal from a previous return) firing after blur was popping
      // the search bar back in while a category screen was open.
      if (menuRevealT.current) clearTimeout(menuRevealT.current);
      if (searchFocusT.current) clearTimeout(searchFocusT.current);
      floatSearch.value = withTiming(0, { duration: 160 });
      setFloatSearchOn(false);
    });
    const onFocus = nav.addListener('focus', () => {
      // SEARCH BAR waits a couple of seconds after returning to Home — the
      // card's landing animation gets the stage to itself, THEN the search
      // bar slides back down. (Menu/tab bar is untouched — returns normally.)
      floatSearch.value = 0;
      setFloatSearchOn(false);
      if (searchFocusT.current) clearTimeout(searchFocusT.current);
      searchFocusT.current = setTimeout(() => {
        const past = lastScrollY.value > SEARCH_REVEAL_Y;
        floatSearch.value = withTiming(past ? 1 : 0, { duration: 260 });
        setFloatSearchOn(past);
      }, 2000);
    });
    return () => { onBlur(); onFocus(); if (searchFocusT.current) clearTimeout(searchFocusT.current); };
  }, [nav]);
  const searchFocusT = useRef<ReturnType<typeof setTimeout> | null>(null);

  // PERF: mount the below-the-fold sections (everything after Play & Win —
  // two screens down) one beat after first paint. Same content, same order;
  // the initial frame just isn't paying for 40+ offscreen images at once.
  const [tailMounted, setTailMounted] = useState(false);
  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() => setTailMounted(true));
    // FAILSAFE — this flag gates every section below the fold. If
    // runAfterInteractions is starved, Home renders barely one screen of
    // content, which leaves the page with nothing to scroll and reads exactly
    // like a frozen screen. Deferring the tail is a perf nicety; never
    // rendering it is a broken page.
    const failsafe = setTimeout(() => setTailMounted(true), 1500);
    return () => { task.cancel(); clearTimeout(failsafe); };
  }, []);


  const onRefresh = () => { setRefreshing(true); setReloadKey((k) => k + 1); };
  // Card taps zoom via the global ProductCard (zoom is built into it now).

  // ── Adaptive header tint (Amazon/Blinkit-style) ──
  // The campaign banner reports its slide's dominant colour; the header wears it
  // as a light top fade, crossfading old → new as the carousel rotates.
  const [bannerTint, setBannerTint] = useState(() => ({ prev: DEFAULT_TINT, curr: DEFAULT_TINT }));
  const tintRef = useRef(bannerTint);
  const tintFade = useSharedValue(1);
  const onBannerTint = useCallback((hex: string) => {
    if (tintRef.current.curr === hex) return;
    tintRef.current = { prev: tintRef.current.curr, curr: hex };
    // Zero the fade BEFORE the new colour commits — the incoming layer mounts
    // invisible and eases in, so the colour never snaps.
    tintFade.value = 0;
    setBannerTint(tintRef.current);
    tintFade.value = withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) });
  }, []);
  const tintFadeStyle = useAnimatedStyle(() => ({ opacity: tintFade.value }));

  // Double-tap on Home tab scrolls back to the top of the page.
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('homeScrollToTop', () => {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    });
    return () => sub.remove();
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      {/* Hero redesign: the banner now bleeds full-bleed under the status bar with
          a transparent header overlaid on it, so status bar icons stay legible over
          the photo. (Was adaptive per night mode; the old dark/light logic is
          commented below in case the hero goes back to a white top section.) */}
      <HomeStatusBarFlip
        scrollY={lastScrollY}
        boundaryY={catSectionY}
        heroBarStyle={festival?.chrome.statusBarStyle === 'dark' ? 'dark-content' : 'light-content'}
      />
      {/* <StatusBar barStyle={night ? 'light-content' : 'dark-content'} /> */}

      {/* ═══ ADAPTIVE-TINT STRIP behind the status bar — commented out per redesign
          request (no more colour-changing background as the banner rotates). Was
          keeping the pinned search bar reading as one continuous coloured app-bar. ═══
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, zIndex: 5 }}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: C.white }]} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: hexA(bannerTint.prev, 0.5) }]} />
        <Animated.View style={[StyleSheet.absoluteFill, tintFadeStyle, { backgroundColor: hexA(bannerTint.curr, 0.5) }]} />
      </View>
      */}

      {/* No top inset padding any more — the banner needs to bleed edge-to-edge
          under the status bar, with the header overlaid transparently on top of it
          (see the HERO block below). Sticky search was dropped along with it: with
          header+search now living INSIDE the hero overlay instead of their own
          white sticky row, there's no separate index to pin. */}
      <View style={{ flex: 1 }}>
        <AnimatedScrollView
          ref={scrollRef as any}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 120 }}
          overScrollMode="never"
          // Long, loose glide: one flick carries far down the page. The default
          // deceleration made the page feel "tight" — momentum died after a
          // section or two. No edge bounce anywhere.
          bounces={false}
          alwaysBounceVertical={false}
          // MUST be per-platform: the same number means opposite things. RN's
          // 'normal' is 0.985 on Android but 0.998 on iOS, so a flat 0.992 reads
          // as "looser than default" on Android and "tighter than default"
          // (nearly 'fast', which is 0.99) on iOS — momentum died in a few
          // hundred px and the page needed flick after flick. Each value here is
          // ~half the platform's normal friction, i.e. the same loose feel.
          // iOS uses Apple's STOCK 'normal' (0.998) — not a hand-picked number.
          // This was briefly 0.999, which is outside the range Apple documents
          // and was never verified on device; it shipped in the same build that
          // came back reporting a frozen Home, so it is not worth keeping as an
          // unknown. 0.998 is already far looser than Android's 0.985 default,
          // which is the whole reason the two platforms need different values.
          decelerationRate={Platform.OS === 'ios' ? 'normal' : 0.992}
          showsVerticalScrollIndicator={false}
          onScroll={onHomeScroll}
          scrollEventThrottle={16}
          // Categories no longer pin on scroll — they scroll away with the rest
          // of the page (was stickyHeaderIndices={[2]}).
          onScrollBeginDrag={markScrollStart}
          onMomentumScrollBegin={markScrollStart}
          onScrollEndDrag={() => markScrollStop(1200)}
          // Load-more fires from THIS event only. It used to be on both, so a
          // single flick (which emits endDrag then momentumEnd) added two pages.
          onMomentumScrollEnd={(e) => { markScrollStop(150); maybeLoadMoreExplore(e); }}
          // No removeClippedSubviews — sections hold transformed/absolute children and
          // Android's subview clipping mis-tracks that combo, blanking detached sections.
          removeClippedSubviews={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.ink} />}
        >
          {/* ═══ HERO — banner bleeds full-bleed edge-to-edge under the status bar;
              header + search float transparently on top of it, per redesign. ═══ */}
          <View>
            {/* ═══════════ BRAND BANNER — swipeable, auto-rotating brand posters ═══════════ */}
            {/* Hero. While the published content is unconfirmed this is a dark block of the
                exact banner height — same colour BannerSlide paints behind its art — so the
                page does not jump when the real poster arrives, and no un-confirmed poster is
                ever shown. */}
            {cmsLoading ? (
              <View style={{ width: BANNER_W, height: BANNER_H, backgroundColor: '#0e0e0e' }} />
            ) : (
              <BrandBanner nav={nav} curveStyle={curveStyle} pausedRef={scrollingRef} gender={cmsGender} section={heroSection} />
            )}

            {/* Festival band + decoration — painted UNDER the header overlay. Only
                mounts when a theme actually has header chrome or a decoration, so
                the un-themed hero renders exactly what it always did. */}
            {festival && festivalHeader
              && (themedHeader || festivalHeader.overlayUrl || festival.decor.kind !== 'none') ? (
              <HeaderDecor
                header={festivalHeader}
                decor={festival.decor}
                // headerH is 0 until onLayout; the estimate is the header's real
                // paddingTop plus its content, not the scrim's much taller box —
                // a too-tall first frame visibly snaps down on every themed mount.
                height={headerH > 0 ? headerH + 24 : 176}
              />
            ) : null}

            {/* Scrim so the header/search stay legible over whichever banner art is
                showing — the new campaign photos have bright sky/wall backgrounds
                at the top, so this needs to be strong (near-solid black) rather
                than a subtle fade, all the way down past the search bar. Suppressed
                under a festival band: the band IS the legibility layer there, and
                black haze over a light band would muddy it. */}
            {!themedHeader ? (
              <LinearGradient
                pointerEvents="none"
                colors={['rgba(0,0,0,0.95)', 'rgba(0,0,0,0.85)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0)']}
                locations={[0, 0.35, 0.75, 1]}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 230 }}
              />
            ) : null}

            {/* Bottom scrim — keeps the HIM/HER switch legible now that it sits
                on the banner's bottom edge instead of the plain page background. */}
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.75)']}
              style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 130 }}
            />

            {/* ═══ HEADER + SEARCH overlay — transparent, sits on top of the banner.
                White text + shadow for legibility over the photo (was dark text on a
                white bar before). Same fields as before, just restyled/repositioned.
                Pulled up out of the safe-area inset (small fixed padding instead of
                insets.top) so it sits right under the status bar, not below it. ═══ */}
            <View
              pointerEvents="box-none"
              onLayout={(e) => setHeaderH(e.nativeEvent.layout.height)}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: 40 }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SP.l }}>
                <View style={{ flex: 1 }}>
                  {/* The wordmark and delivery-ETA lines are CONTENT, so they wait; the search
                      bar, address chip and profile icon below are navigation and always render,
                      because a launch that cannot be interacted with is worse than one with
                      three lines still resolving. */}
                  {cmsLoading ? (
                    <>
                      <Shimmer w={72} h={9} style={{ backgroundColor: 'rgba(255,255,255,0.28)' }} />
                      <Shimmer w={172} h={26} style={{ marginTop: 6, backgroundColor: 'rgba(255,255,255,0.28)' }} />
                    </>
                  ) : (
                    <>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        {festival?.chrome.header.wordmarkUrl ? (
                          <FestivalWordmark uri={festival.chrome.header.wordmarkUrl} ink={headerInk} />
                        ) : (
                          <TrendzoLogo height={16} tint={headerInk} />
                        )}
                        {/* Festival greeting — a NEW surface: renders nothing (zero
                            layout change) outside a festival. */}
                        {festival?.copy.greeting ? (
                          <Text numberOfLines={1} style={[T.caption, { color: headerInk, ...HERO_SHADOW, flexShrink: 1 }]}>
                            {festival.copy.greeting}
                          </Text>
                        ) : null}
                      </View>
                      {/* Delivery ETA — the headline. Mirrors the quick-commerce "X minutes · Y away" line.
                          Still editorial copy, not a live estimate: nothing measures it. Making it
                          CMS-editable at least means ops can correct it without a release. */}
                      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
                        <Text numberOfLines={1} style={[T.h1, { color: headerInk, flexShrink: 0, ...HERO_SHADOW }]}>{headerSection.subtitle ?? '60 minutes'}</Text>
                        <Text numberOfLines={1} style={[T.micro, { color: headerInk, opacity: 0.85, flexShrink: 1 }, HERO_SHADOW]}>{headerSection.kicker ?? ''}</Text>
                      </View>
                    </>
                  )}
                  {/* Delivery location — the real one, tap to re-pin on the map. It read
                      "Bandra, Mumbai 400050" for every shopper in the country. */}
                  <Pressable onPress={openLocationPicker} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4 }}>
                    <RealIcon name="marker" size={13} color={headerInk} />
                    <Text style={[T.caption, { color: headerInk, ...HERO_SHADOW }]} numberOfLines={1}>{placeLabel(place)}</Text>
                    <Feather name="chevron-down" size={13} color={headerInk} />
                  </Pressable>
                </View>
                <Pressable onPress={() => nav.navigate('Profile')} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                  <Feather name="user" size={22} color={headerInk} />
                </Pressable>
              </View>

              {/* ═══════════ SEARCH — overlaid on the banner, frosted/transparent ═══════════ */}
              <AnimatedPressable
                ref={heroSearchRef}
                onPress={() => openSearch(heroSearchRef)}
                style={[{
                  flexDirection: 'row', alignItems: 'center', paddingHorizontal: SP.m, paddingVertical: 12, gap: 10,
                  marginHorizontal: SP.l, marginTop: SP.m, borderWidth: 1,
                  borderColor: hexAlpha(headerInk === '#fff' ? '#FFFFFF' : headerInk, 0.6),
                  // Frosted backing keyed off the theme's status-bar luminance signal:
                  // dark icons ⇒ light band ⇒ a light frost; light icons keep the
                  // shipped dark frost that works over photos.
                  backgroundColor:
                    festival?.chrome.statusBarStyle === 'dark' && themedHeader
                      ? 'rgba(255,255,255,0.5)'
                      : 'rgba(0,0,0,0.35)',
                }, curveStyle]}
              >
                <RealIcon name="search" size={22} color={headerInk} />
                {/* No placeholder text until it is confirmed — the magnifier already says what
                    this control is, so an empty label reads as "loading", not as broken. */}
                <Text style={[T.body, { flex: 1, color: headerInk }]}>
                  {cmsLoading && !festival?.copy.searchPlaceholder ? '' : searchPlaceholder}
                </Text>
                {/* Was a bare icon — not tappable at all. Voice input rides the
                    keyboard's own mic key, so this opens Search focused. */}
                <Pressable onPress={() => openSearch(heroSearchRef)} hitSlop={8}>
                </Pressable>
                <Pressable onPress={() => nav.navigate('ImageSearch')} hitSlop={8}>
                  <RealIcon name="camera" size={16} color={headerInk} />
                </Pressable>
              </AnimatedPressable>

              {/* ═══════════ QUICK CATEGORIES — commented out for now (redesign request).
                  Kept intact below so it can be restored later; not deleted. ═══════════
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: SP.l, gap: SP.s, marginTop: SP.m, paddingBottom: SP.s }}>
                <Pressable onPress={() => nav.navigate('Categories')} style={{ alignItems: 'center', width: 60 }}>
                  <Animated.View style={[{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: C.ink, borderWidth: 1, borderColor: C.hairline }, curveSmStyle]}>
                    <RealIcon name="dashboard" size={22} color={C.white} />
                  </Animated.View>
                  <Text style={[T.micro, { marginTop: 4, textAlign: 'center' }]} numberOfLines={1}>ALL</Text>
                </Pressable>
                {Array.from({ length: Math.max(herCategories.length, himCategories.length) }).map((_, i) => (
                  <QuickCat
                    key={i}
                    her={herCategories[i]}
                    him={himCategories[i]}
                    progress={curveProgress}
                    active={gender}
                    curveSmStyle={curveSmStyle}
                    onPress={(c) => nav.navigate('Categories', { id: c.id, label: c.label })}
                  />
                ))}
              </ScrollView>
              */}
            </View>

            {/* GENDER SWITCH removed from the banner per redesign. `gender` state
                still drives which campaigns/categories/steals show. */}
          </View>

        {/* ═══ MARQUEE — sticks directly to the bottom of the banner, no gap ═══ */}
        {cmsLoading ? null : (
          <Marquee text={str(marqueeSection.config, 'text', 'New styles everyday  //  120+ stores across India  //  60-min delivery  //  Hassle-free returns ')} />
        )}

        {/*
        ╔══════════════════════════════════════════════╗
        ║  FEATURED CATEGORIES — swipeable PNG cutouts  ║
        ║  Image only (no card/border), label below     ║
        ╚══════════════════════════════════════════════╝
        */}
        {/* Sticky wrapper: STATIC styles only (see note above on why nothing
            animated lives directly on this node). Safe-area padding is
            always-on rather than animated in only while docked — a fixed
            small gap under the marquee beats an unreliable animated one. */}
        <View
          // The section no longer docks to the top (see stickyHeader note above),
          // so the old insets.top clearance is just dead space — a small gap
          // under the marquee is all that's needed.
          style={{ backgroundColor: C.white, paddingTop: SP.s, paddingBottom: SP.xs }}
          onLayout={(e) => { catSectionY.value = e.nativeEvent.layout.y; }}
        >
          {/* Bento grid of explore categories — gender-driven (him / her). */}
          {cmsLoading ? null : (
            <ExploreGrid
              nav={nav}
              gender={gender}
              section={exploreSection}
              herSection={exploreRails.her?.['home.explore_grid'] ?? null}
              himSection={exploreRails.him?.['home.explore_grid'] ?? null}
            />
          )}
        </View>

        {/*
        ╔══════════════════════════════════════════════╗
        ║  STEALS — price-banded bento grid             ║
        ║  1 tall hero tile + 2 stacked tiles beside it ║
        ╚══════════════════════════════════════════════╝
        */}
        {cmsLoading ? null : (
        // Culled when off-screen (see LazySection). Note the FlashTimer-style fake
        // countdown inside restarts on remount — it is editorial, not a real clock.
        <LazySection scrollY={lastScrollY}>
        <SectionHead title={stealsSection.title ?? 'STEALS'} action={stealsSection.ctaLabel ?? 'ALL'} onAction={() => nav.navigate('Steals')} hideCaret hideBottomDivider />
        <View style={{ paddingHorizontal: SP.l, flexDirection: 'row', gap: STEAL_GAP }}>
          {(() => {
            // First item is the tall tile; the next two stack beside it. That is the layout,
            // so ordering the section in admin is what chooses the hero.
            const steals = stealsSection.items
              .map((item) => ({ item, source: resolveMedia(item, IMG.card) }))
              .filter(withSource)
              .slice(0, 3);
            // Carry the tile's OWN price ceiling AND category through, so "T-shirts
            // under ₹1499" opens the ₹1499 band scoped to T-shirts. The authored link
            // is a bare `{route:'Steals'}` with no params, so both are merged in as
            // extraParams rather than requiring every tile to be re-authored.
            //
            // The category is what was missing: the label alone is decoration, so every
            // tile used to open the same all-category grid with only the price differing.
            const goSteals = (item: CmsItem) => () => {
              const maxPaise = priceCeilingPaise(item.content);
              const categorySlug = str(item.content, 'categorySlug');
              const params = {
                ...(maxPaise ? { maxPaise } : {}),
                ...(categorySlug ? { categorySlug } : {}),
              };
              const merged = Object.keys(params).length ? params : undefined;
              if (!openLink(nav, item.link, merged)) nav.navigate('Steals', merged);
            };
            if (steals.length === 0) return null;
            return (
              <>
                {steals[0] ? (
                  <StealTile
                    label={str(steals[0].item.content, 'label')}
                    priceLine={str(steals[0].item.content, 'priceLine')}
                    qualifier={str(steals[0].item.content, 'qualifier', 'Starting at')}
                    img={steals[0].source}
                    width={STEAL_COL_W}
                    height={STEAL_BIG_H}
                    curveSmStyle={curveSmStyle}
                    onPress={goSteals(steals[0].item)}
                  />
                ) : null}
                <View style={{ gap: STEAL_GAP }}>
                  {steals.slice(1, 3).map((s) => (
                    <StealTile
                      key={s.item.key}
                      label={str(s.item.content, 'label')}
                      priceLine={str(s.item.content, 'priceLine')}
                      img={s.source}
                      width={STEAL_COL_W}
                      height={STEAL_SMALL_H}
                      curveSmStyle={curveSmStyle}
                      onPress={goSteals(s.item)}
                    />
                  ))}
                </View>
              </>
            );
          })()}
        </View>
        </LazySection>
        )}

        {/*
        ╔══════════════════════════════════════════════╗
        ║  TOP STORIES OF THE WEEK — editorial carousel ║
        ╚══════════════════════════════════════════════╝
        */}
        {/* Both self-hide when they have no items, so they need no extra gate — an unconfirmed
            payload yields empty sections and they render nothing. Culling also stops
            the carousel's auto-advance interval while it is off-screen. */}
        <LazySection scrollY={lastScrollY}>
          <TopStories nav={nav} gender={cmsGender} section={storiesSection} />
        </LazySection>

        {cmsLoading ? null : (
          <ReelsForYouSection
            nav={nav}
            gender={cmsGender}
            scrollY={lastScrollY}
            focused={homeFocused}
            features={cms['home.reels_features']!}
            previews={cms['home.reels_previews']!}
            banner={cms['home.reels_banner']!}
          />
        )}

        {/*
        ╔══════════════════════════════════════════════╗
        ║  SHOP BY OCCASION — seasonal hero + card row  ║
        ╚══════════════════════════════════════════════╝
        */}
        <LazySection scrollY={lastScrollY}>
        <View style={{ marginTop: SP.xl }}>
          {(() => {
            const bg = resolveConfigMedia(occasionSection.config, 'backgroundAssetKey', 'backgroundImageUrl', IMG.hero);
            const cards = occasionSection.items
              .map((item) => ({ item, source: resolveMedia(item, IMG.card), label: str(item.content, 'label') }))
              .filter(withSource);
            if (cards.length === 0) return null;
            return (
              // Full-bleed campaign background. The centered heading sits near the top over the
              // models, and the product cards sit ON the image's empty lower area.
              <View style={{ height: OCC_SECTION_H, overflow: 'hidden' }}>
                {bg ? <CachedImage source={bg} style={StyleSheet.absoluteFillObject as any} resizeMode="cover" /> : null}

                {/* Centered heading. */}
                <Pressable onPress={() => nav.navigate('ShopByOccasion')} style={{ alignItems: 'center', paddingTop: SP.l }}>
                  <Text style={[T.h2, { textAlign: 'center', textTransform: 'uppercase' }]}>
                    {occasionSection.title ?? 'Shop by Occasion'}
                  </Text>
                </Pressable>

                {/* Product cards pinned to the bottom, sitting on top of the image. */}
                <View style={{ position: 'absolute', left: 0, right: 0, bottom: SP.l }}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: OCC_CARD_PAD, gap: OCC_CARD_GAP }}
                  >
                    {cards.map((c) => (
                      <OccasionCard
                        key={c.item.key}
                        label={c.label}
                        img={c.source}
                        curveSmStyle={curveSmStyle}
                        onPress={() => {
                          if (!openLink(nav, c.item.link)) {
                            nav.navigate('ShopByOccasion', { occasion: c.label.toLowerCase() });
                          }
                        }}
                      />
                    ))}
                  </ScrollView>
                </View>
              </View>
            );
          })()}
        </View>
        </LazySection>

        {/*
        ╔══════════════════════════════════════════════╗
        ║  FLASH FIT OF THE DAY — bundle grid (fit)     ║
        ╚══════════════════════════════════════════════╝
        */}
        <LazySection scrollY={lastScrollY}>
          <FlashFitBundle section={flashFitSection} onOpen={() => nav.navigate('FlashFit')} />
        </LazySection>

        {/* ═══════════ SHOP BY VIBE — commented out for now (redesign request).
            Kept intact below so it can be restored later; not deleted.
        <SectionHead title="SHOP BY" emphasis="VIBE" action="ALL" onAction={() => nav.navigate('Categories')} />
        <View style={{ paddingHorizontal: SP.l, marginTop: SP.s }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            {Array.from({ length: Math.max(herCategories.length, himCategories.length) }).map((_, i) => (
              <VibeTile
                key={i}
                index={i}
                her={herCategories[i]}
                him={himCategories[i]}
                progress={curveProgress}
                active={gender}
                curveSmStyle={curveSmStyle}
                onPress={(c) => nav.navigate('Categories', { id: c.id, label: c.label })}
              />
            ))}
          </View>
        </View>
        ═══════════ */}

        <Animated.View style={feedPushStyle} onLayout={(e) => { feedBaseY.value = e.nativeEvent.layout.y; }}>
        {tailMounted && (<>

        {/*
        ╔══════════════════════════════════════════════╗
        ║  TRY AND BUY — cutout models over wordmark    ║
        ╚══════════════════════════════════════════════╝
        */}
        {cmsLoading ? null : (
        <LazySection scrollY={lastScrollY} baseY={feedBaseY}>
        <View style={{ marginTop: SP.xl, paddingHorizontal: SP.l }}>
          {/* centred section heading (like Shop by Occasion) */}
          <View style={{ alignItems: 'center', marginBottom: SP.m }}>
            <Text style={[T.h2, { textAlign: 'center', textTransform: 'uppercase' }]}>{tryOnSection.title ?? 'See It On You'}</Text>
            <Text style={[T.caption, { color: C.dim, marginTop: 8, textAlign: 'center' }]}>{tryOnSection.subtitle ?? ''}</Text>
          </View>
          {/* BIG BOX — the WHOLE box is the tap target.
              Only the small "View" caption at the very bottom was pressable, so
              tapping the artwork (which is what the section invites) did
              nothing at all — including not opening the sign-in sheet a guest
              needs before try-on. */}
          <Pressable
            onPress={() => requireAuth(() => { if (!openLink(nav, tryOnSection.items[0]?.link)) nav.navigate('TryOnPicker'); })}
            style={[{ height: rf(430), overflow: 'hidden' }, BORDER(1)]}
          >
            {/* soft grey gradient backdrop */}
            <LinearGradient colors={['#C9C9C9', '#ECECEC']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFillObject} />
            {/* big wordmark near the TOP — sits behind the models' heads, where the cutout is transparent */}
            <Text adjustsFontSizeToFit numberOfLines={1} style={{ position: 'absolute', top: rf(8), left: SP.m, right: SP.m, textAlign: 'center', fontFamily: 'Inter_900Black', fontSize: rf(84), letterSpacing: -1, color: '#A6A6A6', textTransform: 'uppercase' }}>{str(tryOnSection.config, 'wordmark', 'Try & Buy')}</Text>
            {/* cutout models on top — transparent bg lets the wordmark show through */}
            {(() => {
              const cutout = resolveMedia(tryOnSection.items[0], IMG.hero);
              return cutout ? <CachedImage source={cutout} style={{ width: '100%', height: '100%' }} resizeMode="contain" /> : null;
            })()}
            {/* plain "Explore" caption, pinned to the bottom (no box/bg). Not a
                Pressable any more — the box above owns the tap. */}
            <View
              pointerEvents="none"
              style={{ position: 'absolute', left: 0, right: 0, bottom: SP.m, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}
            >
              <Text style={[T.button, { color: C.ink }]}>{tryOnSection.ctaLabel ?? 'View'}</Text>
              <Feather name="arrow-right" size={16} color={C.ink} />
            </View>
          </Pressable>
        </View>
        </LazySection>
        )}

        {/*
        ╔══════════════════════════════════════════════╗
        ║  EXPLORE MORE — Filters + infinite product grid ║
        ╚══════════════════════════════════════════════╝
        */}
        {/* Culled like the rest — the biggest single block on the page (20+ product
            cards per page). Load-more only fires near the bottom, where this is
            live by definition, and the frozen placeholder keeps contentSize stable
            so maybeLoadMoreExplore's metrics are unaffected while it is culled. */}
        <LazySection scrollY={lastScrollY} baseY={feedBaseY}>
        <View>
          {/* heading with Sort & Filter controls on the right */}
          <View style={{ paddingHorizontal: SP.l, marginTop: SP.xl, marginBottom: SP.m }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={[T.h2, { textTransform: 'uppercase', flex: 1 }]} numberOfLines={1}>Explore More</Text>
              {/* Sort (left) */}
              <Pressable
                onPress={() => setSortSheet(true)}
                style={[{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: exploreSort === 'Popular' ? C.white : C.ink, marginRight: 6 }, BORDER(1)]}
              >
                <Feather name="bar-chart-2" size={12} color={exploreSort === 'Popular' ? C.ink : C.white} />
                <Text style={[T.caption, { color: exploreSort === 'Popular' ? C.ink : C.white }]}>Sort</Text>
              </Pressable>
              {/* Filter (right) */}
              <Pressable
                onPress={() => setFilterSheet(true)}
                style={[{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: exploreFilter === 'ALL' ? C.white : C.ink }, BORDER(1)]}
              >
                <RealIcon name="filter" size={12} color={exploreFilter === 'ALL' ? C.ink : C.white} />
                <Text style={[T.caption, { color: exploreFilter === 'ALL' ? C.ink : C.white }]}>{exploreFilter === 'ALL' ? 'Filter' : exploreFilter}</Text>
              </Pressable>
            </View>
          </View>

          {/* The filter + copy + sort + Array.from used to run in an IIFE inside the
              render body, so all of it re-ran on EVERY Home render — including
              once per second from the flash countdown. Memoised on its real inputs. */}
          <View>
            <View style={{ paddingHorizontal: SP.l, marginBottom: SP.s }}>
              <Text style={[T.micro]}>
                {exploreLoading && !showingHeldExplore
                  ? 'Loading…'
                  : `${exploreMatchCount || renderedExplore.length} results · ${exploreFilter} · ${exploreSort}`}
              </Text>
            </View>

            {/* 2-col grid — use the shared ProductCard so every tile opens
                the product with the same smooth zoom morph as elsewhere. */}
            {exploreLoading && !showingHeldExplore ? (
              <View style={{ paddingHorizontal: SP.l }}>
                <ProductGridSkeleton count={4} />
              </View>
            ) : (
              // Fades in when the rail's own content changes. Keyed on the held flag too, so a
              // hold does NOT replay the entrance — the point of holding is that nothing moves.
              <MotiView
                // Keyed on filter/sort only. Including `gender` restarted this from opacity 0 on
                // every flip, and since the products swap instantly it blanked the largest block on
                // the page. A filter or sort change genuinely replaces the list, so a fade there is
                // honest; a rail swap is not.
                key={showingHeldExplore ? 'explore-held' : `explore-${exploreFilter}-${exploreSort}`}
                from={{ opacity: showingHeldExplore ? 1 : 0, translateY: showingHeldExplore ? 0 : 10 }}
                animate={{ opacity: 1, translateY: 0 }}
                transition={{ type: 'timing', duration: showingHeldExplore ? 0 : 260 }}
                style={{ paddingHorizontal: SP.l, flexDirection: 'row', flexWrap: 'wrap', gap: SP.s }}
              >
                {renderedExplore.map((p, i) => (
                  // styles.exploreCard, NOT an inline object: ProductCard is
                  // React.memo'd and a fresh `style={{...}}` each render gave it a
                  // new prop identity every time, so the memo never once held.
                  <ProductCard key={p.id + '-' + i} p={p} style={styles.exploreCard} />
                ))}
              </MotiView>
            )}

            {!showingHeldExplore && exploreMatchCount > 0 && exploreExhausted && (
              <View style={{ paddingVertical: SP.xl, alignItems: 'center' }}>
                <Text style={[T.caption, { color: C.dim }]}>
                  {`That's all ${exploreMatchCount} ${exploreFilter === 'ALL' ? 'products' : exploreFilter.toLowerCase()}`}
                </Text>
              </View>
            )}

            {exploreFailed && (
              <CatalogError onRetry={() => setReloadKey((k) => k + 1)} />
            )}

            {/* Two different nothings: the filter excluded everything the store
                has, or the store has nothing on this rail at all. */}
            {!showingHeldExplore && !exploreLoading && !exploreFailed && exploreMatchCount === 0 && (
              <View style={[{ marginHorizontal: SP.l, marginTop: SP.m, padding: SP.xl, alignItems: 'center', backgroundColor: C.white }, BORDER(1)]}>
                <RealIcon name="search" size={32} color={C.dim} />
                <Text style={[T.h3, { marginTop: 8 }]}>
                  {(exploreProducts?.length ?? 0) > 0 ? 'No matches' : 'Nothing here yet'}
                </Text>
                <Text style={[T.caption, { marginTop: 4, textAlign: 'center' }]}>
                  {(exploreProducts?.length ?? 0) > 0
                    ? 'Try a different filter or search term'
                    : 'New drops land here as stores go live. Pull to refresh.'}
                </Text>
              </View>
            )}
          </View>
        </View>
        </LazySection>

        {/* ═══════════ FOOTER ═══════════ */}
        {cmsLoading ? null : (
          <View style={{ paddingHorizontal: SP.l, marginTop: SP.huge }}>
            <Text style={[T.micro, { textAlign: 'center', marginTop: 8 }]}>{footerSection.title ?? 'End.Stream · Trendzo'}</Text>
            <Text style={[T.micro, { textAlign: 'center', marginTop: 4 }]}>{footerSection.subtitle ?? ''}</Text>
          </View>
        )}
        </>)}
        </Animated.View>
        </AnimatedScrollView>

        {/* Viewport fades — content appears to emerge at the top and dissolve at
            the bottom while scrolling. Non-interactive. The status-bar band is
            SOLID white (content scrolled straight under the clock/battery icons
            and collided with them); the fade starts below the bar. */}
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 44 }, topFadeStyle]}>
          <View style={{ height: insets.top, backgroundColor: '#FFFFFF' }} />
          <LinearGradient
            colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0)']}
            style={{ flex: 1 }}
          />
        </Animated.View>
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.9)']}
          style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 84 }}
        />

        {/* ═══ FLOATING SEARCH — pinned at the very top. Hidden while scrolling,
            slides down when scrolling stops, and only once past the banner. ═══ */}
        <Animated.View
          pointerEvents={floatSearchOn ? 'auto' : 'none'}
          style={[{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: insets.top + 6, paddingBottom: 10, paddingHorizontal: SP.l, backgroundColor: C.bg, zIndex: 50, elevation: 50 }, floatSearchStyle]}
        >
          <AnimatedPressable ref={floatSearchRef} onPress={() => openSearch(floatSearchRef)} style={[{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: SP.m, paddingVertical: 12, gap: 10, borderWidth: 1, borderColor: C.hairline, backgroundColor: C.white }, curveStyle]}>
            <RealIcon name="search" size={20} color={C.ink} />
            <Text style={[T.body, { flex: 1, color: C.dim }]}>{searchPlaceholder}</Text>
            {/* Was a bare icon — see the hero bar's mic note. */}
            <Pressable onPress={() => openSearch(floatSearchRef)} hitSlop={8}>
            </Pressable>
            <Pressable onPress={() => nav.navigate('ImageSearch')} hitSlop={8}>
              <RealIcon name="camera" size={16} color={C.ink} />
            </Pressable>
          </AnimatedPressable>
        </Animated.View>
      </View>

      {/* EXPLORE MORE — Filter bottom sheet */}
      <OptionSheet
        visible={filterSheet}
        title="Filter"
        options={['ALL', 'Tops', 'Bottomwear', 'Footwear', 'Accessories', 'Dresses']}
        selected={exploreFilter}
        onSelect={(v) => { setExploreFilter(v as typeof exploreFilter); setFilterSheet(false); }}
        onClose={() => setFilterSheet(false)}
      />
      {/* EXPLORE MORE — Sort bottom sheet */}
      <OptionSheet
        visible={sortSheet}
        title="Sort by"
        options={['Popular', 'Price: Low to High', 'Price: High to Low', 'Rating', 'Biggest Discount']}
        selected={exploreSort}
        onSelect={(v) => { setExploreSort(v as typeof exploreSort); setSortSheet(false); }}
        onClose={() => setSortSheet(false)}
      />
    </View>
  );
}

// ─── FESTIVAL WORDMARK — the theme's uploaded mark, with the bundled logo as
//     the error fallback. Remote art ships pre-colored, so it is NEVER tinted;
//     only the bundled-PNG fallback takes the header ink. ───
function FestivalWordmark({ uri, ink }: { uri: string; ink: string }) {
  const [dead, setDead] = useState(false);
  if (dead) return <TrendzoLogo height={16} tint={ink} />;
  return (
    <CachedImage
      source={{ uri }}
      resizeMode="contain"
      style={{ height: 20, width: 140 }}
      onError={() => setDead(true)}
    />
  );
}

// ─── STATUS-BAR FLIP — isolated so the light↔dark icon flip at the category
//     boundary re-renders ONLY this (a <StatusBar/> and nothing else), not the
//     whole HomeScreen. The full-page re-render at that exact scroll offset was
//     the hero's Category→Steals boundary jitter. ───
function HomeStatusBarFlip({ scrollY, boundaryY, heroBarStyle = 'light-content' }: {
  scrollY: SharedValue<number>;
  boundaryY: SharedValue<number>;
  /** Bar style while the hero is on screen — a light festival band wants dark icons. */
  heroBarStyle?: 'light-content' | 'dark-content';
}) {
  const [dark, setDark] = useState(false);
  useAnimatedReaction(
    () => scrollY.value >= boundaryY.value - 1,
    (pinned, prev) => { if (pinned !== prev) runOnJS(setDark)(pinned); },
    [],
  );
  // Pinned past the hero the page is white, so icons are always dark there.
  return <StatusBar barStyle={dark ? 'dark-content' : heroBarStyle} />;
}

// ─── LAZY SECTION — viewport culling for Home's below-fold sections ───
// Home is ONE ScrollView with removeClippedSubviews={false} (see the note on the
// scroll props), so every section is drawn on EVERY frame no matter how far
// off-screen — measured on a Galaxy A34, a fling produced a frame only every
// ~42ms (~24fps), ~30ms of it render-thread sync and ~22ms GPU. This wrapper is
// the same viewport gate ReelsForYouSection already uses, generalised: children
// render only within ±1–2 screens of the viewport; culled sections leave behind
// a fixed-height placeholder so the content size, sibling onLayout y's
// (catSectionY etc.) and the scroll position never shift.
//
// The comparison runs as a worklet and runOnJS fires only on a crossing, so it
// costs nothing per scroll frame. Sections start LIVE and cull only after their
// first real onLayout (h.value guard) — first paint is exactly as before.
// `baseY` is for sections whose parent is not the scroll content itself (the
// feedPush Animated.View): their onLayout y is parent-relative, so the parent's
// own content y is added.
function LazySection({ scrollY, baseY, children }: {
  scrollY: SharedValue<number>;
  baseY?: SharedValue<number>;
  children: React.ReactNode;
}) {
  const [live, setLive] = useState(true);
  // Last height measured while live — becomes the placeholder height on cull.
  const liveH = useRef(0);
  const [ph, setPh] = useState(0);
  const y = useSharedValue(0);
  const h = useSharedValue(0);
  const flip = (vis: boolean) => {
    if (!vis) setPh(liveH.current);
    setLive(vis);
  };
  useAnimatedReaction(
    () => {
      if (h.value === 0) return true; // unmeasured — never cull before first layout
      const top = (baseY ? baseY.value : 0) + y.value;
      return top + h.value > scrollY.value - SCREEN_H && top < scrollY.value + SCREEN_H * 2;
    },
    (vis, prev) => { if (vis !== prev) runOnJS(flip)(vis); },
    [],
  );
  return (
    <View
      onLayout={(e) => {
        y.value = e.nativeEvent.layout.y;
        h.value = e.nativeEvent.layout.height;
        if (live) liveH.current = e.nativeEvent.layout.height;
      }}
      style={live ? undefined : { height: ph }}
    >
      {live ? children : null}
    </View>
  );
}

// FlashTimer lived here: a countdown starting at a hardcoded 2:47:19 that wrapped back
// to 23h on reaching zero. It was never rendered, and the Flash Fit screen ran a second,
// different fake clock. Countdowns now come from the featured drop's endsAt.
// ─── CAMPAIGN BANNER — swipeable, auto-rotating Trendzo campaign posters ───
// Posters and their tints are the `home.hero` CMS section now. The art is 1080×1440 (3:4) and
// the banner box matches, so posters show uncropped — that constraint is on whoever uploads,
// and the admin picker states it.
//
// The tint is a LIGHT pastel of each poster's dominant colour, sampled from the art, driving
// the Amazon/Blinkit-style adaptive top gradient. It rides on the item so a new poster brings
// its own; there is no longer a parallel array to keep in step with the images.
const DEFAULT_TINT = '#f4e6c3';
const hexA = (hex: string, a: number) => {
  const h = hex.replace('#', '');
  return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`;
};

// 3:4 banner box — full-bleed edge-to-edge (redesign), matches the campaign art
// aspect ratio exactly (no crop).
const { height: SCREEN_H } = Dimensions.get('window');
const BANNER_W = W;
// Was a 3:4 ratio (~1.33x width) — too short. Ties to screen height instead
// so the hero reads as a proper full banner, closer to the reference layout.
// (0.78 was too tall — pushed Featured Categories off the first screen; dialed
// back so the marquee + categories peek into view without scrolling.)
const BANNER_H = Math.round(SCREEN_H * 0.72);
// How far the adaptive tint reaches into the page: past the gender switch (~60)
// and the banner's top margin, ending at the MIDDLE of the banner.
const CONTENT_TINT_H = 60 + SP.l + Math.round(BANNER_H / 2);
// Overlap the content-side tint into the header overlay's tail end (see below) —
// swallows any sub-pixel rounding gap between the two so there's never a seam.
const SEAM_OVERLAP = 16;

// ─── CATEGORIES TO EXPLORE — gender-driven bento grid ────────────────────────
/**
 * One trending-category tile, crossfading between the two rails.
 *
 * Both rails' art is mounted at once and slid across a clipped window on a conveyor driven by
 * `progress` (AppState's `curveProgress`, 0 = HIM, 1 = HER, sprung on every gender commit). The
 * label dissolves through a blur rather than cutting: the outgoing glyph fades to transparent over
 * the FIRST half of the travel leaving only its shadow, and the incoming one sharpens over the
 * SECOND half — sequenced so the two are never both readable.
 *
 * This is the technique `VibeTile` / `QuickCat` used before the redesign, which is the animation
 * being restored here. It matters that it is driven by a shared value: every frame runs on the UI
 * thread, so the crossfade survives the JS thread being busy with the rail's data swap.
 *
 * `herImg`/`himImg` may be null when only one rail is cached — then the tile just shows whichever
 * it has and the flip degrades to an instant swap, which is what happens before the other rail's
 * payload has been prefetched.
 */
function ExploreCard({
  herLabel,
  himLabel,
  herImg,
  himImg,
  progress,
  dirSign,
  active,
  w,
  h,
  onPress,
  onZoom,
}: {
  herLabel: string;
  himLabel: string;
  herImg: MediaSource | null;
  himImg: MediaSource | null;
  progress: SharedValue<number>;
  /** +1 = incoming art enters from the RIGHT, -1 = from the LEFT — set per flip
   *  from the swipe direction, so the conveyor always follows the finger. */
  dirSign: SharedValue<number>;
  active: 'her' | 'him';
  w: number;
  h: number;
  onPress: () => void;
  onZoom?: (frame: { x: number; y: number; w: number; h: number }) => void;
}) {
  // The colour box only fills the lower ~78%; the model PNG fills the full
  // frame (uncropped) and is layered on top, so its head/shoulders rise out of
  // the box on top.
  // onZoom: measure the tile's on-screen frame and hand it to the caller so
  // the CategoryZoom hero-morph can take off from EXACTLY this rect.
  // measureToRoot, NOT raw measureInWindow: raw window-y may or may not include
  // the status bar depending on the Android device, which made the morph take
  // off and land a status-bar height ABOVE the tapped card. The provider-root
  // normalisation is the same one product-card zooms already use.
  const boxRef = useRef<View>(null);
  const { measureToRoot } = useZoom();
  const handlePress = () => {
    if (!onZoom) return onPress();
    const node = boxRef.current;
    if (!node) return onPress();
    measureToRoot(node, (f) => {
      if (f) onZoom(f);
      else onPress();
    });
  };

  // Only one rail's art resolved — nothing to crossfade, so render it plainly.
  const single = herImg === null || himImg === null;

  // Conveyor, direction-aware: the incoming tile enters from dirSign's side and
  // the outgoing one exits through the opposite edge. dirSign is flipped at
  // flip time (see flipGender) so the same formulas serve both travel
  // directions — swipe left brings art in from the right, swipe right from the
  // left, and repeated same-direction swipes always enter from the same side.
  const himStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -dirSign.value * w * progress.value }] }));
  const herStyle = useAnimatedStyle(() => ({ transform: [{ translateX: dirSign.value * w * (1 - progress.value) }] }));

  const ink = C.ink;
  const inkClear = `${ink}00`;
  const himLblStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: interpolate(p, [0, 0.3, 0.5, 1], [1, 1, 0, 0], 'clamp'),
      color: interpolateColor(p, [0, 0.25, 1], [ink, inkClear, inkClear]),
      textShadowRadius: interpolate(p, [0, 0.35, 1], [0, 10, 10], 'clamp'),
    };
  });
  const herLblStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: interpolate(p, [0, 0.5, 0.65, 1], [0, 0, 1, 1], 'clamp'),
      color: interpolateColor(p, [0, 0.75, 1], [inkClear, inkClear, ink]),
      textShadowRadius: interpolate(p, [0, 0.6, 1], [10, 10, 0], 'clamp'),
    };
  });

  const fill = [StyleSheet.absoluteFillObject, { zIndex: 5 }] as any;

  return (
    <Pressable onPress={handlePress} style={{ width: w, zIndex: 2 }}>
      {/* overflow:hidden is what makes it read as a conveyor rather than two sliding cards */}
      <View ref={boxRef} collapsable={false} style={{ width: w, height: h, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: h * 0.78, backgroundColor: '#f1f1f1' }} />
        {single ? (
          <CachedImage source={(herImg ?? himImg)!} style={fill} resizeMode="contain" />
        ) : (
          <>
            <Animated.View style={[StyleSheet.absoluteFillObject, { zIndex: 5 }, himStyle]}>
              <CachedImage source={himImg!} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
            </Animated.View>
            <Animated.View style={[StyleSheet.absoluteFillObject, { zIndex: 5 }, herStyle]}>
              <CachedImage source={herImg!} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
            </Animated.View>
          </>
        )}
      </View>
      {single ? (
        <Text numberOfLines={1} style={[T.caption, { width: w, color: C.ink, marginTop: 6, textAlign: 'center' }]}>
          {active === 'her' ? herLabel || himLabel : himLabel || herLabel}
        </Text>
      ) : (
        // Both labels stacked in the same slot so neither moves; only their blur/alpha animates.
        <View style={{ width: w, height: 16, marginTop: 6 }}>
          <Animated.Text
            numberOfLines={1}
            style={[T.caption, { position: 'absolute', left: 0, right: 0, textAlign: 'center', textShadowColor: C.ink }, himLblStyle]}
          >
            {himLabel}
          </Animated.Text>
          <Animated.Text
            numberOfLines={1}
            style={[T.caption, { position: 'absolute', left: 0, right: 0, textAlign: 'center', textShadowColor: C.ink }, herLblStyle]}
          >
            {herLabel}
          </Animated.Text>
        </View>
      )}
    </Pressable>
  );
}

// Pastel dome tints for the CategoryZoom hero-morph — salmon first to match
// the reference art, then a rotation so neighbouring tiles differ.
const ZOOM_TINTS = ['#E8A79A', '#A9BFE6', '#BDE3C3', '#E6D3A9', '#D9B8E6', '#A9DEDA', '#E6B8C4'];

function ExploreGrid({ nav, gender, section, herSection, himSection }: {
  nav: any;
  gender: 'her' | 'him';
  section: CmsSection;
  /** Both rails, when cached — that is what makes the tile crossfade possible. */
  herSection?: CmsSection | null;
  himSection?: CmsSection | null;
}) {
  const { curveProgress, setGenderFromDrag } = useApp();
  // The grid's shape is fixed at 3 / (1 + headline) / 3, so it needs exactly seven cards.
  // Anything unresolvable is dropped, and the layout below reads defensively rather than
  // indexing blind — a section short of seven now renders a shorter grid instead of crashing.
  /**
   * Tiles paired across both rails, so each one can crossfade its own art.
   *
   * `item` stays the ACTIVE rail's item — it owns the tap target, the zoom tint and the label the
   * `Categories` screen receives, so behaviour is unchanged. Only the visuals are doubled up.
   *
   * Pairing is by position, which is what the design intends: slot 1 on HER and slot 1 on HIM are
   * the same shelf, so they are the two faces of one tile. A rail that is short simply yields a
   * null on that side and the tile renders single-source.
   */
  const cats = useMemo(() => {
    const build = (sec: CmsSection | null | undefined) =>
      (sec?.items ?? [])
        .map((item) => ({ item, source: resolveMedia(item, IMG.card), label: str(item.content, 'label') }))
        .filter(withSource);

    const activeList = build(section);
    const herList = herSection ? build(herSection) : activeList;
    const himList = himSection ? build(himSection) : activeList;
    const n = Math.max(activeList.length, herList.length, himList.length);

    return Array.from({ length: n }, (_, i) => {
      const her = herList[i] ?? null;
      const him = himList[i] ?? null;
      const act = activeList[i] ?? (gender === 'her' ? her : him) ?? her ?? him;
      return {
        // Stable across the flip, deliberately: keyed on BOTH rails, so it is the same string
        // whichever rail is active. Keying on the active item's key (the obvious thing) remounted
        // every tile on every flip — which blanked the section AND made the conveyor impossible,
        // because a remounted view has no previous frame to animate from.
        key: `${her?.item.key ?? 'x'}~${him?.item.key ?? 'x'}`,
        item: act?.item,
        label: act?.label ?? '',
        source: act?.source ?? null,
        herLabel: her?.label ?? '',
        himLabel: him?.label ?? '',
        herImg: her?.source ?? null,
        himImg: him?.source ?? null,
      };
    }).filter((c) => c.item !== undefined && (c.herImg !== null || c.himImg !== null));
  }, [section, herSection, himSection, gender]);
  const go = (item: CmsItem, label: string) => {
    if (!openLink(nav, item.link)) nav.navigate('Categories', { label });
  };
  // Tap → hero-morph: measure the tapped tile's on-screen frame and hand it to
  // CategoryZoom so the dome/circle takes off from exactly that card. The tint rides on the
  // item when set, so a new card brings its own instead of inheriting whatever ZOOM_TINTS
  // happened to sit at its index.
  const goZoom = (c: (typeof cats)[number], i: number) => (frame: { x: number; y: number; w: number; h: number }) =>
    // The frame arrives from ExploreCard's measureToRoot ALREADY in the zoom
    // root's space — the one and only coordinate correction. Do NOT rebase it
    // again here: stacking rebaseFrame on top shifted every flight down by
    // exactly one status-bar height (the "opens/closes a little below the
    // tile" bug, twice).
    nav.navigate('CategoryZoom', {
      label: c.label,
      // The ACTIVE rail's art, so the hero-morph takes off from what is actually on screen.
      img: c.source ?? (gender === 'her' ? c.herImg : c.himImg),
      tint: color(c.item!.content, 'tint', ZOOM_TINTS[i % ZOOM_TINTS.length]!),
      _frame: frame,
    });
  const EX_CW = (W - SP.l * 2 - EX_GAP * 2) / 3; // 3 columns
  const EX_H = Math.round(EX_CW * 1.32);         // every card uses the same image height
  const him = gender === 'him';
  // Conveyor entry side: +1 = incoming art enters from the right, -1 from the
  // left. The button uses +1; a swipe passes the side the finger came from.
  const dirSign = useSharedValue(1);
  // dir = edge the NEW content should enter from. The conveyor formulas run on
  // `progress` in a fixed him↔her direction, so the sign flips for the 1→0
  // (her→him) transition to keep the art entering through the requested edge.
  const flipGenderDir = (dir: 1 | -1) => {
    const next = him ? 'her' : 'him';
    dirSign.value = next === 'her' ? dir : -dir;
    curveProgress.value = withSpring(next === 'her' ? 1 : 0, GENDER_SPRING);
    setGenderFromDrag(next);
  };
  const flipGender = () => flipGenderDir(1);
  // Swipe anywhere over the grid to flip — fires on finger LIFT (mid-drag
  // re-render dropped frames), direction-aware: swipe left brings the next
  // set in from the right and vice versa. Vertical movement fails instantly
  // so page scroll is untouched; taps still land on the cards. The VIEW
  // HIM/HER button below stays as the discoverable affordance.
  const swipeFlip = Gesture.Pan()
    .activeOffsetX([-16, 16])
    .failOffsetY([-14, 14])
    .onEnd((e) => {
      const v = e.velocityX !== 0 ? e.velocityX : e.translationX;
      runOnJS(flipGenderDir)(v < 0 ? 1 : -1);
    });
  // Headline is authored as one string with newlines; each line keeps its own hand-tuned
  // highlighter geometry below, which is layout rather than content.
  const headlineLines = (section.title ?? '').split('\n').filter(Boolean);
  const highlight = color(section.config, 'highlightColor', C.accent);
  const HL_GEOMETRY = [
    { left: 12, right: -3 },
    { left: 0, right: -8 },
    { left: 10, right: -10 },
  ];
  return (
    <GestureDetector gesture={swipeFlip}>
    <View style={{ paddingHorizontal: SP.l, paddingTop: SP.m }}>
      {/* Row 1 — three cards (static, always mounted → no reload on open) */}
      <View style={{ flexDirection: 'row', gap: EX_GAP }}>
        {cats.slice(0, 3).map((c, i) => (
          <ExploreCard key={c.key} herLabel={c.herLabel} himLabel={c.himLabel} herImg={c.herImg} himImg={c.himImg} progress={curveProgress} dirSign={dirSign} active={gender} w={EX_CW} h={EX_H} onPress={() => go(c.item!, c.label)} onZoom={goZoom(c, i)} />
        ))}
      </View>

      {/* Row 2 — card left, headline right (same layout for both genders).
          The "View <other>" button switches gender. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: EX_GAP, marginTop: SP.l }}>
        {cats[3] ? (
          <ExploreCard herLabel={cats[3].herLabel} himLabel={cats[3].himLabel} herImg={cats[3].herImg} himImg={cats[3].himImg} progress={curveProgress} dirSign={dirSign} active={gender} w={EX_CW} h={EX_H} onPress={() => go(cats[3]!.item!, cats[3]!.label)} onZoom={goZoom(cats[3], 3)} />
        ) : (
          <View style={{ width: EX_CW, height: EX_H }} />
        )}
        <View style={{ flex: 1, alignSelf: 'stretch', justifyContent: 'center', paddingLeft: SP.s }}>
          <View style={{ alignSelf: 'flex-start' }}>
            {headlineLines.map((line, i) => {
              const geo = HL_GEOMETRY[Math.min(i, HL_GEOMETRY.length - 1)]!;
              const isLast = i === headlineLines.length - 1;
              return (
                <View key={line} style={{ alignSelf: 'flex-start', marginTop: i === 0 ? 0 : -2 }}>
                  <View style={{ position: 'absolute', left: geo.left, right: geo.right, bottom: 3, height: 10, backgroundColor: highlight }} />
                  <Text style={[T.h2, { textTransform: 'uppercase' }]}>{line}</Text>
                  {/* The dot only ever sat beside the final line. */}
                  {isLast ? (
                    <View style={{ position: 'absolute', right: -23, bottom: 1, width: 18, height: 18, borderRadius: 9, backgroundColor: highlight }} />
                  ) : null}
                </View>
              );
            })}
          </View>
          {/* Swipe affordance — the gesture is invisible without a hint. */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: SP.s }}>
            <Feather name="chevrons-left" size={12} color={C.dim} />
            <Text style={[T.micro, { color: C.dim, textTransform: 'uppercase', letterSpacing: 1 }]}>Swipe to switch</Text>
            <Feather name="chevrons-right" size={12} color={C.dim} />
          </View>
        </View>
      </View>

      {/* Row 3 — three cards (static) */}
      <View style={{ flexDirection: 'row', gap: EX_GAP, marginTop: SP.m }}>
        {cats.slice(4, 7).map((c, i) => (
          <ExploreCard key={c.key} herLabel={c.herLabel} himLabel={c.himLabel} herImg={c.herImg} himImg={c.himImg} progress={curveProgress} dirSign={dirSign} active={gender} w={EX_CW} h={EX_H} onPress={() => go(c.item!, c.label)} onZoom={goZoom(c, i + 4)} />
        ))}
      </View>

      {/* Gender switch — the section's own full-width CTA, standard app button. */}
      <BrutalButton
        label={him ? 'VIEW HER' : 'VIEW HIM'}
        iconRight="refresh-cw"
        onPress={flipGender}
        block
        style={{ marginTop: SP.l }}
      />
    </View>
    </GestureDetector>
  );
}

// One campaign poster inside the banner carousel — plain full-bleed slide,
// no scale/fade (that left gaps around the shrinking art). The dots below
// carry the "changing" feedback instead.
function BannerSlide({ item, onPress }: { item: { source: any }; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ width: W }}>
      {/* Campaign art — full-bleed edge-to-edge 3:4, no overlay/border (the poster IS the design).
          Dark backing (was white) so any un-painted frame — e.g. when the Search
          overlay lifts on close — blends with the banner's dark scrim instead of
          flashing bright white. */}
      <View style={{ width: BANNER_W, height: BANNER_H, overflow: 'hidden', backgroundColor: '#0e0e0e' }}>
        <CachedImage source={item.source} style={StyleSheet.absoluteFillObject as any} resizeMode="cover" />
      </View>
    </Pressable>
  );
}

type BannerSlideData = { id: string; source: any; tint: string; item: CmsItem };

function BrandBanner({ nav, curveStyle, pausedRef, gender, section, onTint }: { nav: any; curveStyle: any; pausedRef?: React.MutableRefObject<boolean>; gender: 'her' | 'him'; section: CmsSection; onTint?: (hex: string) => void }) {
  // Campaign art only — full-bleed, the art carries its own typography.
  // Slides whose art this build cannot resolve (an asset key added after it shipped, with no
  // uploaded URL) are dropped rather than rendered as a black rectangle.
  const rawData = useMemo<BannerSlideData[]>(
    () =>
      section.items
        .map((item) => {
          const source = resolveMedia(item, IMG.hero);
          return source === null
            ? null
            : { id: item.key, source, tint: color(item.content, 'tint', DEFAULT_TINT), item };
        })
        .filter((x): x is BannerSlideData => x !== null),
    [section.items],
  );
  // Hold the last non-empty set. The hero is full-bleed and BANNER_H tall, so unmounting it —
  // which is what an empty `data` used to do — collapses the whole page and is the single most
  // visible part of the reported flip flash. There is now always a poster to crossfade FROM.
  const data = useLastNonEmpty(rawData);
  const autoplayMs = num(section.config, 'autoplayMs', 3500);
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList>(null);
  // Drives the per-slide crossfade/scale below — the outgoing poster shrinks
  // and fades while the incoming one grows to full size, instead of a flat cut.
  const scrollX = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler({ onScroll: (e) => { scrollX.value = e.contentOffset.x; } });

  // Tell the header which colour the visible poster is (adaptive top gradient).
  useEffect(() => { onTint?.(data[index]?.tint ?? data[0]?.tint ?? DEFAULT_TINT); }, [index, gender, data]);

  // Gender flip swaps the campaign set — restart the carousel from slide 1 so
  // the fresh gender's art is what the user sees.
  useEffect(() => {
    setIndex(0);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [gender]);

  // Auto-advance every 3.5s, looping back. Pauses while the user is swiping (otherwise the
  // timer fires mid-swipe and yanks the poster back, so swipes look like they do nothing).
  // A swipe should never open the campaign page. Set true the moment a drag
  // starts and clear it a beat after the drag/momentum ends, so the tap that
  // fires on finger-lift after a swipe is ignored.
  const swipingRef = useRef(false);
  const clearSwipeSoon = () => { setTimeout(() => { swipingRef.current = false; }, 60); };

  const timer = useRef<any>(null);
  const stop = () => { if (timer.current) { clearInterval(timer.current); timer.current = null; } };
  const start = () => {
    stop();
    timer.current = setInterval(() => {
      // Hold the rotation while the page is scrolling — the animated
      // full-width poster swap was stealing frames mid-scroll.
      if (pausedRef?.current) return;
      setIndex(prev => {
        const next = (prev + 1) % data.length;
        listRef.current?.scrollToOffset({ offset: next * W, animated: true });
        return next;
      });
    }, autoplayMs);
  };
  // Only auto-rotate while the Home screen is focused — when the user navigates away the
  // timer (and its animated scrolling) stops, so it doesn't burn GPU / cause lag off-screen.
  useFocusEffect(useCallback(() => { if (data.length > 1) start(); return stop; }, [data.length, autoplayMs]));

  // Nothing to show — the section is empty or every slide's art is unresolvable. Render
  // nothing rather than an empty full-height black box where the hero should be.
  if (data.length === 0) return null;

  return (
    // Keyed by gender so switching the ALL/MEN/WOMEN tab crossfades the banner
    // in with a gentle zoom instead of the old hard `animated:false` cut.
    // NOT keyed on gender. A key change remounts the FlatList and every poster inside it, and a
    // freshly mounted ExpoImage paints nothing for a frame — on a full-bleed hero that is the most
    // visible part of the blink. The slide list swaps its own data and the effect above resets the
    // index, so the poster changes with no unmount at all.
    <MotiView
      from={{ scale: 1.02 }}
      animate={{ scale: 1 }}
      transition={{ type: 'timing', duration: 320, easing: Easing.out(Easing.cubic) }}
    >
      <AnimatedFlatList
        ref={listRef}
        data={data}
        horizontal
        pagingEnabled
        // No rubber-band past the first/last poster — overscroll was revealing
        // the white page behind the banner.
        bounces={false}
        alwaysBounceHorizontal={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        keyExtractor={(b: any) => b.id as string}
        getItemLayout={(_: any, i: number) => ({ length: W, offset: W * i, index: i })}
        // Android defaults list clipping ON — with the parent scroll translated it
        // blanks the posters after scrolling away and back. 3-4 slides; keep attached.
        removeClippedSubviews={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => { swipingRef.current = true; stop(); }}
        onScrollEndDrag={clearSwipeSoon}
        onMomentumScrollEnd={(e: any) => { setIndex(Math.round(e.nativeEvent.contentOffset.x / W)); start(); clearSwipeSoon(); }}
        renderItem={({ item }: { item: any }) => (
          <BannerSlide
            item={item as BannerSlideData}
            onPress={() => {
              if (swipingRef.current) return;
              // The slide's own link, falling back to the gender's edit page — which is what
              // every poster pointed at before the content moved into the CMS.
              const slide = item as BannerSlideData;
              if (!openLink(nav, slide.item.link)) nav.navigate(gender === 'her' ? 'ForHer' : 'ForHim');
            }}
          />
        )}
      />
    </MotiView>
  );
}

// ─── TOP STORIES — editorial "In the spotlight" carousel ─────────────────────
// Centered heading + subheading, a snapping row of finished tall posters with a
// small "TRENDING NOW" card label, and pagination dots.
const STORY_CARD_W = Math.round(W - 104);          // narrower so both neighbours peek in
const STORY_IMG_H = Math.round(STORY_CARD_W * 1.32);
const STORY_SNAP = STORY_CARD_W + STEAL_GAP; // same gutter as the STEALS bento grid

type StoryPoster = { id: string; source: any; item: CmsItem };

function StoryCard({ s, i, storyN, scrollX, nav, label }: { s: StoryPoster; i: number; storyN: number; scrollX: SharedValue<number>; nav: any; label: string }) {
  // Smoothly grow the card as it reaches the centre and shrink the neighbours —
  // driven off the live scroll offset, so it eases continuously (never a jump).
  // No opacity change — side cards stay fully visible, just smaller.
  const aStyle = useAnimatedStyle(() => {
    const input = [(i - 1) * STORY_SNAP, i * STORY_SNAP, (i + 1) * STORY_SNAP];
    const scale = interpolate(scrollX.value, input, [0.9, 1, 0.9], 'clamp');
    const translateY = interpolate(scrollX.value, input, [8, 0, 8], 'clamp');
    // Scale toward the INNER edge (the one facing the centre card) so the
    // shrink never widens the gutter — the gap between cards stays constant
    // (matches the STEALS bento). Right-side cards anchor left, left-side right.
    const origin = i * STORY_SNAP - scrollX.value >= 0 ? 'left center' : 'right center';
    return { transformOrigin: origin, transform: [{ scale }, { translateY }] };
  });
  return (
    <Animated.View style={[{ width: STORY_CARD_W }, aStyle]}>
      <Pressable
        // Open THIS story, not the top of the page. The rail is tripled for
        // looping, so `i` spans three copies — `i % storyN` is the real story.
        // The page is indexed rather than keyed because the two CMS sections use
        // different key spaces (home.top_stories is `her-story-1`, while
        // page.top_stories is `hs1`); position is the only reliable join.
        onPress={() => {
          const storyIndex = storyN > 0 ? ((i % storyN) + storyN) % storyN : 0;
          if (!openLink(nav, s.item.link, { storyIndex })) nav.navigate('TopStories', { storyIndex });
        }}
        style={{ backgroundColor: C.white, borderWidth: 1, borderColor: C.hairline, overflow: 'hidden' }}
      >
        <Text style={[T.caption, { textAlign: 'center', paddingVertical: 12 }]}>
          {label}
        </Text>
        <View style={{ width: '100%', height: STORY_IMG_H }}>
          <CachedImage source={s.source} style={{ width: '100%', height: '100%' } as any} resizeMode="cover" />
        </View>
      </Pressable>
    </Animated.View>
  );
}

function TopStories({ nav, gender, section }: { nav: any; gender: 'her' | 'him'; section: CmsSection }) {
  const rawStories = useMemo<StoryPoster[]>(
    () =>
      section.items
        .map((item) => {
          const source = resolveMedia(item, IMG.hero);
          return source === null ? null : { id: item.key, source, item };
        })
        .filter((s): s is StoryPoster => s !== null),
    [section.items],
  );
  // Same reason as the hero: never unmount a rail that already had posters.
  const stories = useLastNonEmpty(rawStories);
  const cardLabel = str(section.config, 'cardLabel', 'Trending Now');
  const storyN = stories.length;
  // Three copies make the row loop seamlessly; the gender key remounts this
  // section at the correct middle-copy offset whenever HER/HIM changes.
  const storyLoop = [...stories, ...stories, ...stories];
  const storyMid = storyN * STORY_SNAP;
  const [index, setIndex] = useState(0);
  // Start at the middle-copy offset so the scale interpolation is correct on the
  // very first frame — otherwise every visible card reads as "off-centre" and
  // renders shrunk (too much gutter) until the first swipe syncs the real offset.
  const scrollX = useSharedValue(storyMid);
  const listRef = useRef<any>(null);
  const onScroll = useAnimatedScrollHandler({ onScroll: (e) => { scrollX.value = e.contentOffset.x; } });

  // Replaces the old `key={gender}` remount: re-centre on the middle copy when the rail changes,
  // so the scale interpolation is correct on the first frame without unmounting a single poster.
  useEffect(() => {
    setIndex(0);
    scrollX.value = storyMid;
    listRef.current?.scrollTo({ x: storyMid, animated: false });
  }, [gender, storyMid]);

  const onSettle = (x: number) => {
    if (storyN === 0) return;
    const abs = Math.round(x / STORY_SNAP);
    setIndex(((abs % storyN) + storyN) % storyN);
    // Recenter into the middle copy so there's always room to swipe both ways.
    if (abs < storyN || abs >= storyN * 2) {
      const target = (abs % storyN) * STORY_SNAP + storyMid;
      listRef.current?.scrollTo({ x: target, animated: false });
    }
  };

  // Every poster is out of window, unresolvable, or the section is off. Drop the whole block
  // rather than render a heading over an empty rail.
  if (storyN === 0) return null;

  return (
    <View style={{ marginTop: SP.xl }}>
      <Pressable onPress={() => nav.navigate('TopStories')}>
        <Text style={[T.h2, { textAlign: 'center', textTransform: 'uppercase' }]}>
          {section.title ?? 'Top Stories of the Week'}
        </Text>
        <Text style={[T.body, { color: C.dim, textAlign: 'center', marginTop: 3 }]}>
          {section.ctaLabel ?? 'In the spotlight'}
        </Text>
      </Pressable>

      <Animated.ScrollView
        ref={listRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={STORY_SNAP}
        decelerationRate="fast"
        disableIntervalMomentum
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentOffset={{ x: storyMid, y: 0 }}
        contentContainerStyle={{ paddingHorizontal: (W - STORY_CARD_W) / 2, gap: STEAL_GAP, paddingTop: SP.l, paddingBottom: SP.s }}
        onMomentumScrollEnd={(e) => onSettle(e.nativeEvent.contentOffset.x)}
      >
        {storyLoop.map((s, i) => (
          <StoryCard key={`${s.id}-${i}`} s={s} i={i} storyN={storyN} scrollX={scrollX} nav={nav} label={cardLabel} />
        ))}
      </Animated.ScrollView>

      {/* Pagination dots */}
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: SP.s }}>
        {stories.map((_, i) => (
          <View
            key={i}
            style={{ width: i === index ? 8 : 6, height: i === index ? 8 : 6, borderRadius: 4, backgroundColor: i === index ? C.ink : C.hairline }}
          />
        ))}
      </View>
    </View>
  );
}

// ─── MARQUEE — infinite auto-scrolling ticker, sits flush under the banner ───
// Classic seamless-loop trick: render the text twice back to back and scroll
// left by exactly one copy's width, then snap back to 0 — since the second
// copy is sitting right where the first started, the reset is invisible.
function Marquee({ text }: { text: string }) {
  const [segW, setSegW] = useState(0);
  const tx = useSharedValue(0);
  // `withRepeat(..., -1)` has no stop condition, and Home stays mounted behind
  // the other tabs — so this marquee used to keep animating on Reels, Category
  // and the Bag. Cancel it on blur.
  useFocusEffect(useCallback(() => {
    if (!segW) return;
    // Deferred start: with freezeOnBlur on the tabs, the focus event fires while
    // the screen is still thawing — starting the repeat in the same tick left the
    // ticker permanently stuck after returning from another tab or a pushed
    // screen. Waiting for interactions (and one more frame) starts it only once
    // the screen is live again and the nav transition is done.
    let raf = 0;
    const task = InteractionManager.runAfterInteractions(() => {
      raf = requestAnimationFrame(() => {
        tx.value = 0;
        tx.value = withRepeat(withTiming(-segW, { duration: segW * 22, easing: Easing.linear }), -1, false);
      });
    });
    return () => { task.cancel(); cancelAnimationFrame(raf); cancelAnimation(tx); };
  }, [segW, tx]));
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }] }));
  const seg = (
    <Text numberOfLines={1} style={[T.caption, { color: C.white }]}>
      {text}
    </Text>
  );
  return (
    <View style={{ height: 34, backgroundColor: C.ink, overflow: 'hidden', justifyContent: 'center' }}>
      <Animated.View style={[{ flexDirection: 'row' }, style]}>
        <View onLayout={(e) => setSegW(e.nativeEvent.layout.width)}>{seg}</View>
        {seg}
      </Animated.View>
    </View>
  );
}

// ─── PLAY & WIN — Tap to open circle, tap card to navigate ───
const CIRCLE_R = 140;
const PW = 82;
const PH = 110;
const SECTION_HEAD_H = 70; // approx height of SectionHead
const CLOSED_PH = SECTION_HEAD_H + PH + 70;
const OPEN_PH = SECTION_HEAD_H + CIRCLE_R * 2 + PH + 40;
const GAME_MAP: any = { g1:'DailyReward', g2:'SpinWheel', g3:'LuckyDraw', g4:'StyleQuiz', g5:'InviteFriends', g6:'AppChallenges' };
// Realistic 3D icon per game — replaces the old flat Ionicons glyphs.
const GAME_ICON: Record<string, RealIconName> = { g1: 'gift', g2: 'wheel', g3: 'trophy', g4: 'palette', g5: 'friends', g6: 'fire' };

function PlayWheelSection({ nav, expandP }: { nav: any; expandP: SharedValue<number> }) {
  const closeRot = useSharedValue(0);
  const isOpen = useRef(false);

  const toggle = () => {
    // Spin the close button forward on every toggle (open AND close).
    closeRot.value = withSpring(closeRot.value + 360, { damping: 14, stiffness: 90, mass: 0.9 });
    const next = !isOpen.current;
    isOpen.current = next;
    // Drives BOTH the card fan AND the parent's push-down of the feed below, entirely via
    // GPU transforms (translateY) -> NOTHING re-lays-out, so no reflow = no lag/jitter.
    // One crisp eased timing -> no spring tail (no "stopping"/hitch at the end).
    expandP.value = withTiming(next ? 1 : 0, { duration: 340, easing: Easing.out(Easing.cubic) });
  };

  return (
    // FIXED height. The wheel fans out into the gap that opens BELOW it (the parent slides
    // the rest of the feed down by the same amount). No height animation = no reflow.
    <View style={{ height: CLOSED_PH }}>
      <SectionHead title="PLAY" emphasis="& WIN" />
      <View style={{ width: W, flex: 1, alignItems: 'center' }}>
        {GAMES.map((g, i) => (
          <PlayGameCard
            key={g.id}
            game={g}
            index={i}
            progress={expandP}
            onTap={() => {
              if (!isOpen.current) { toggle(); return; }
              nav.navigate(GAME_MAP[g.id] || 'DailyReward');
            }}
          />
        ))}
        {/* Close button */}
        <PlayCloseBtn progress={expandP} rotation={closeRot} onPress={toggle} />
      </View>
      <PlayLabel progress={expandP} />
    </View>
  );
}

function PlayGameCard({ game, index, progress, onTap }: { game: any; index: number; progress: any; onTap: () => void }) {
  const total = GAMES.length;
  const mid = (total - 1) / 2;
  const offset = index - mid;
  const cardCurve = useGenderCurve(12);

  // Stacked fan position
  const sX = offset * 18;
  const sY = Math.abs(offset) * 4;
  const sRot = offset * 5;

  // Circle position — evenly around 360°
  const angle = -90 + (index / total) * 360;
  const rad = (angle * Math.PI) / 180;
  const cX = Math.cos(rad) * CIRCLE_R;
  const cY = Math.sin(rad) * CIRCLE_R;

  // When closed: cards at top of the card area (top: 0)
  // When open: circle center at CIRCLE_R (so top card at 0, bottom card at 2*CIRCLE_R)
  // NOTE: the vertical `top: CIRCLE_R * p` is folded into translateY below. `top` is a
  // LAYOUT property — animating it per-frame relaid out every card (+ its children) on
  // every spring frame and caused the open/close jitter. translateY is the exact same
  // visual offset but GPU-only (no layout), so the animation is unchanged, just smooth.
  const animStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      transform: [
        { translateX: sX + (cX - sX) * p },
        { translateY: CIRCLE_R * p + sY + (cY - sY) * p },
        { rotate: `${sRot * (1 - p)}deg` },
        { scale: 1 + p * 0.15 },
      ],
    };
  });

  const dark = index % 2 !== 0;
  const fg = dark ? C.white : C.ink;
  const bg = dark ? C.ink : C.white;
  const dimC = dark ? C.white : C.dim;

  return (
    <Animated.View style={[{
      position: 'absolute', top: 0, width: PW, height: PH,
      zIndex: total - Math.abs(Math.round(offset)),
    }, animStyle]}>
      <AnimatedPressable onPress={onTap} style={[{ flex: 1, padding: 6, backgroundColor: bg, justifyContent: 'center', alignItems: 'center', gap: 8, overflow: 'hidden' }, BORDER(1), cardCurve]}>
        <RealIcon name={GAME_ICON[game.id] ?? 'gift'} size={24} color={fg} />
        <Text style={[T.micro, { color: fg, textAlign: 'center' }]} numberOfLines={2}>{game.title}</Text>
      </AnimatedPressable>
    </Animated.View>
  );
}

function PlayCloseBtn({ progress, rotation, onPress }: { progress: any; rotation: any; onPress: () => void }) {
  // `top` folded into translateY (layout → GPU-only) to kill the per-frame relayout.
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: p,
      transform: [{ translateY: CIRCLE_R * p }, { scale: 0.4 + p * 0.6 }],
    };
  });
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));
  const btnCurve = useGenderCurve(20);
  return (
    <Animated.View style={[{ position: 'absolute', top: PH / 2 - 20, width: 40, height: 40, zIndex: 200 }, style]}>
      <AnimatedPressable onPress={onPress} style={[{ flex: 1, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, btnCurve]}>
        <Animated.View style={iconStyle}>
          <Feather name="x" size={20} color={C.white} />
        </Animated.View>
      </AnimatedPressable>
    </Animated.View>
  );
}

function PlayLabel({ progress }: { progress: any }) {
  const style = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
  }));
  return (
    <Animated.View style={[{ alignSelf: 'center', marginTop: SP.s }, style]}>
      <Text style={[T.micro, { textAlign: 'center' }]}>{'[ Tap deck to open ]'}</Text>
    </Animated.View>
  );
}

// ─── GENDER SWITCH — Animated dot sliding on a track ───────
const DOT_SIZE = 20;
const TRACK_H = 34;

// Shared spring config — used by drag, taps, and the AppState sync effect so
// every path into curveProgress feels identical. High stiffness/low mass so a
// tap snaps the puck across almost instantly instead of visibly travelling.
const GENDER_SPRING = { damping: 26, stiffness: 500, mass: 0.5, overshootClamping: false } as const;

function GenderSwitch({ gender, onSwitch, onPhoto }: { gender: 'her' | 'him'; onSwitch: (g: 'her' | 'him') => void; onPhoto?: boolean }) {
  // curveProgress = 0 → HIM (sharp square, left), = 1 → HER (round, right).
  // Single shared source of truth — drag updates it in real time and every
  // other UI element (cards, tab bar, buttons) reacts instantly.
  const { curveProgress, setGenderFromDrag } = useApp();
  const [trackW, setTrackW] = useState(0);
  const trackWShared = useSharedValue(0);
  const startProgress = useSharedValue(0);
  // Worklets can't call the C Proxy on the UI thread — snapshot the colors
  // we need on the JS thread and pass them in as plain strings. On the banner
  // photo it's always white-on-dark regardless of night mode (matches the
  // rest of the header overlay).
  const activeColor = onPhoto ? '#FFFFFF' : '#000000';
  const dimColor = onPhoto ? 'rgba(255,255,255,0.55)' : '#666666';
  const lineColor = onPhoto ? 'rgba(255,255,255,0.75)' : C.ink;
  const pukColor = onPhoto ? '#FFFFFF' : C.ink;
  const gripColor = onPhoto ? '#000000' : '#FFFFFF';
  // Pill backdrop — same frosted treatment as the search bar above it, so the
  // switch reads as a defined control instead of bare text floating on the photo.
  const pillStyle = useAnimatedStyle(() => ({ borderRadius: onPhoto ? curveProgress.value * 16 : 0 }));
  // "Wheel" spin — a quick multi-turn flourish on the puck whenever a switch
  // commits (tap OR drag release), on top of its normal slide.
  const spin = useSharedValue(0);
  const spinToggle = () => {
    spin.value = withTiming(spin.value + 720, { duration: 420, easing: Easing.out(Easing.cubic) });
  };

  // Square slides from left to right, rounds itself based on progress, and
  // spins like a fast-rolling wheel on every commit.
  const dotStyle = useAnimatedStyle(() => {
    const maxX = Math.max(trackWShared.value - DOT_SIZE, 0);
    return {
      transform: [{ translateX: curveProgress.value * maxX }, { rotate: `${spin.value}deg` }],
      borderRadius: curveProgress.value * (DOT_SIZE / 2),
    };
  });

  // Labels + their outline boxes dim / highlight smoothly — live
  // interpolation, no timing jitter.
  const himTextStyle = useAnimatedStyle(() => ({
    color: interpolateColor(curveProgress.value, [0, 1], [activeColor, dimColor]),
  }));
  const herTextStyle = useAnimatedStyle(() => ({
    color: interpolateColor(curveProgress.value, [0, 1], [dimColor, activeColor]),
  }));
  // Same her=rounded/him=sharp rule as every other brutalist box on the page —
  // both boxes round together since it's a global "her mode" style, not a
  // per-side thing.
  const himBoxStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(curveProgress.value, [0, 1], [activeColor, dimColor]),
    borderRadius: curveProgress.value * 10,
  }));
  const herBoxStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(curveProgress.value, [0, 1], [dimColor, activeColor]),
    borderRadius: curveProgress.value * 10,
  }));

  // Committing from the drag path: set the ref flag via context so the
  // AppState effect does not re-spring curveProgress (the gesture already did).
  const commitFromDrag = (g: 'him' | 'her') => {
    spinToggle();
    setGenderFromDrag(g);
  };

  // Tapping a label or the track. Drives curveProgress directly on the UI
  // thread — same as the drag path — instead of calling the plain setGender
  // setter and waiting for AppState's effect to react after React's render
  // commits. That extra render round-trip was the "takes so much time
  // before it moves" lag; driving it here makes tap and drag feel identical.
  const commitFromTap = (g: 'him' | 'her') => {
    spinToggle();
    curveProgress.value = withSpring(g === 'her' ? 1 : 0, GENDER_SPRING);
    setGenderFromDrag(g);
  };

  // Drag gesture — moves the square along the track and updates curveProgress live.
  // activeOffsetX lets pure taps fall through to the Pressable underneath,
  // failOffsetY prevents vertical scroll from accidentally becoming a drag.
  const panGesture = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .failOffsetY([-12, 12])
    .onBegin(() => {
      startProgress.value = curveProgress.value;
    })
    .onUpdate((e) => {
      const maxX = Math.max(trackWShared.value - DOT_SIZE, 1);
      const next = Math.min(1, Math.max(0, startProgress.value + e.translationX / maxX));
      curveProgress.value = next;
    })
    .onEnd((e) => {
      const maxX = Math.max(trackWShared.value - DOT_SIZE, 1);
      const final = Math.min(1, Math.max(0, startProgress.value + e.translationX / maxX));
      // Velocity-biased snap — flicks in either direction commit immediately
      // even if the square hasn't crossed the midpoint.
      const velocityBias = e.velocityX / 1200;
      const target = Math.min(1, Math.max(0, final + velocityBias)) >= 0.5 ? 1 : 0;
      const nextGender: 'her' | 'him' = target === 1 ? 'her' : 'him';
      // Commit the gender IMMEDIATELY on release. The old spring-completion
      // callback (runOnJS inside withSpring) silently failed to fire on the
      // new architecture, leaving MODE/banner/API data stuck on the previous
      // gender while the visuals (curveProgress) showed the new one. The
      // commit re-render is cheap now (per-gender catalog cache), so it no
      // longer needs to wait for the spring to land.
      curveProgress.value = withSpring(target, GENDER_SPRING);
      runOnJS(commitFromDrag)(nextGender);
    });

  // Tap-on-line handler: tap left of midpoint → HIM, right of midpoint → HER.
  // Runs through the normal setter so AppState's effect drives the spring.
  const handleTrackTap = (x: number) => {
    if (trackW <= 0) return;
    commitFromTap(x < trackW / 2 ? 'him' : 'her');
  };

  return (
    <View style={{ paddingHorizontal: SP.l, paddingBottom: onPhoto ? SP.m : 0, marginTop: SP.s }}>
      <Animated.View style={[
        { flexDirection: 'row', alignItems: 'center' },
        onPhoto ? { paddingHorizontal: SP.m, paddingVertical: SP.s, borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)', backgroundColor: 'rgba(0,0,0,0.35)' } : null,
        onPhoto ? pillStyle : null,
      ]}>
        {/* HIM — boxed outline instead of a floating arrow glyph, wired to
            the track by a short connector so it reads as one drawn piece. */}
        <Pressable onPress={() => commitFromTap('him')} hitSlop={12}>
          <Animated.View style={[{ borderWidth: 1.5, paddingHorizontal: 8, paddingVertical: 3 }, himBoxStyle]}>
            <Animated.Text style={[T.caption, himTextStyle, onPhoto ? HERO_SHADOW : null]}>
              HIM
            </Animated.Text>
          </Animated.View>
        </Pressable>
        <View style={{ width: SP.s, height: 1.5, backgroundColor: lineColor }} />

        {/* Track: full tap target wrapping the middle line + draggable puck */}
        <Pressable
          onPress={(e) => handleTrackTap(e.nativeEvent.locationX)}
          style={{ flex: 1, height: TRACK_H, justifyContent: 'center' }}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            setTrackW(w);
            trackWShared.value = w;
          }}
        >
          {/* Middle line — runs edge to edge, connecting straight into the HIM/HER boxes */}
          <View style={{ position: 'absolute', left: 0, right: 0, height: 1.5, backgroundColor: lineColor }} />

          {/* Draggable square — grows a border radius as it slides, spins on commit.
              Three grip lines inside it are the "this is draggable" cue,
              replacing the old MODE/TAP-OR-DRAG text hint below. */}
          <GestureDetector gesture={panGesture}>
            <Animated.View
              hitSlop={16}
              style={[{
                width: DOT_SIZE,
                height: DOT_SIZE,
                backgroundColor: pukColor,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                gap: 2,
              }, dotStyle]}
            >
              <View style={{ width: 1.5, height: DOT_SIZE * 0.4, backgroundColor: gripColor, opacity: 0.8 }} />
              <View style={{ width: 1.5, height: DOT_SIZE * 0.4, backgroundColor: gripColor, opacity: 0.8 }} />
              <View style={{ width: 1.5, height: DOT_SIZE * 0.4, backgroundColor: gripColor, opacity: 0.8 }} />
            </Animated.View>
          </GestureDetector>
        </Pressable>

        {/* HER — boxed outline, mirrors HIM */}
        <View style={{ width: SP.s, height: 1.5, backgroundColor: lineColor }} />
        <Pressable onPress={() => commitFromTap('her')} hitSlop={12}>
          <Animated.View style={[{ borderWidth: 1.5, paddingHorizontal: 8, paddingVertical: 3 }, herBoxStyle]}>
            <Animated.Text style={[T.caption, herTextStyle, onPhoto ? HERO_SHADOW : null]}>
              HER
            </Animated.Text>
          </Animated.View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

// ─── QUICK CATEGORY — one box under the search bar. The box is a clipping
// wrapper: as the gender bar drags toward HER, the HIM icon slides OUT the
// left edge while the HER icon slides IN from the right — a conveyor scrubbed
// live by curveProgress (dragging back plays the same motion in reverse).
const QC_BOX = 44;
const QC_LBL = 60;
function QuickCat({ her, him, progress, active, curveSmStyle, onPress }: {
  her?: Category;
  him?: Category;
  progress: SharedValue<number>;
  active: 'her' | 'him';
  curveSmStyle: any;
  onPress: (c: Category) => void;
}) {
  // HIM: centered at p=0 → fully out the left edge at p=1.
  // HER: parked outside the right edge at p=0 → centered at p=1.
  const himStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -QC_BOX * progress.value }],
  }));
  const herStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: QC_BOX * (1 - progress.value) }],
  }));
  // Labels don't move — they blur/unblur in place. RN has no animatable text
  // blur filter, so we fake it: as a label fades its text-shadow radius grows
  // (soft halo = blur-out), while the incoming one sharpens as it fades in.
  const ink = C.ink;
  const inkClear = ink + '00';
  // Sequenced, non-overlapping: over the FIRST half of the drag the outgoing
  // label dissolves to a full blur (glyph fades to transparent so only its
  // blurred shadow remains) and disappears; over the SECOND half the incoming
  // label appears as a blur smear and sharpens. Never both readable at once.
  const himLblStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: interpolate(p, [0, 0.3, 0.5, 1], [1, 1, 0, 0], 'clamp'),
      color: interpolateColor(p, [0, 0.25, 1], [ink, inkClear, inkClear]),
      textShadowRadius: interpolate(p, [0, 0.35, 1], [0, 10, 10], 'clamp'),
    };
  });
  const herLblStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: interpolate(p, [0, 0.5, 0.65, 1], [0, 0, 1, 1], 'clamp'),
      color: interpolateColor(p, [0, 0.75, 1], [inkClear, inkClear, ink]),
      textShadowRadius: interpolate(p, [0, 0.6, 1], [10, 10, 0], 'clamp'),
    };
  });
  const cat = (active === 'her' ? her : him) ?? her ?? him;
  if (!cat) return null;
  const center = { alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <Pressable onPress={() => onPress(cat)} style={{ alignItems: 'center', width: QC_LBL }}>
      <Animated.View style={[{ width: QC_BOX, height: QC_BOX, backgroundColor: C.white, borderWidth: 1, borderColor: C.hairline, overflow: 'hidden' }, curveSmStyle]}>
        {him && (
          <Animated.View style={[StyleSheet.absoluteFillObject, center, himStyle]}>
            <RealIcon name={categoryIconName(him.label)} size={24} />
          </Animated.View>
        )}
        {her && (
          <Animated.View style={[StyleSheet.absoluteFillObject, center, herStyle]}>
            <RealIcon name={categoryIconName(her.label)} size={24} />
          </Animated.View>
        )}
      </Animated.View>
      <View style={[{ width: QC_LBL, height: 13, marginTop: 4 }, center]}>
        {him && (
          <Animated.Text numberOfLines={1} style={[T.micro, { textAlign: 'center', position: 'absolute', left: 0, right: 0, textShadowColor: ink, textShadowOffset: { width: 0, height: 0 } }, himLblStyle]}>
            {him.label}
          </Animated.Text>
        )}
        {her && (
          <Animated.Text numberOfLines={1} style={[T.micro, { textAlign: 'center', position: 'absolute', left: 0, right: 0, textShadowColor: ink, textShadowOffset: { width: 0, height: 0 } }, herLblStyle]}>
            {her.label}
          </Animated.Text>
        )}
      </View>
    </Pressable>
  );
}

// ─── FEATURED CAT TILE — plain, static-size tile. The dock shrink is a
// single scale transform on the whole row's wrapper (featuredScaleStyle),
// not per-tile animation, so this stays a cheap, ordinary component.
function FeaturedCatTile({ item, onPress }: {
  item: { id: string; label: string; img: string | number };
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={{ alignItems: 'center', width: FEATURED_TILE_W }}>
      <CachedImage source={item.img} style={{ width: FEATURED_TILE_W, height: FEATURED_TILE_W * 1.24 }} resizeMode="contain" />
      <Text style={[T.caption, { color: C.ink, marginTop: 4, textAlign: 'center' }]} numberOfLines={1}>{item.label}</Text>
    </Pressable>
  );
}

// ─── STEAL TILE — consistent three-level merchandising hierarchy:
// product name, small qualifier, then the large price.
function StealTile({ label, priceLine, qualifier = 'Under', img, height, width, curveSmStyle, onPress }: {
  label: string;
  priceLine: string;
  qualifier?: string;
  // A bundled require() id or an uploaded `{ uri }` — CachedImage takes either, which is what
  // makes the CMS's bundled-or-uploaded media model transparent to every tile on this screen.
  img: MediaSource;
  height: number;
  width: number;
  curveSmStyle: any;
  onPress: () => void;
}) {
  const amount = priceLine.replace(/^[^₹]*/, '');
  return (
    <AnimatedPressable
      onPress={onPress}
      style={[{ width, height, overflow: 'hidden', backgroundColor: C.white }, BORDER(1), curveSmStyle]}
    >
      <CachedImage source={typeof img === 'string' ? { uri: img } : img} style={StyleSheet.absoluteFillObject as any} resizeMode="cover" />
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.7)']}
        start={{ x: 0, y: 0.55 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFillObject as any}
      />
      <View style={{ position: 'absolute', left: SP.s, right: SP.s, bottom: SP.s }}>
        <Text style={
          label === 'T-shirts'
            ? { fontFamily: 'Inter_900Black', fontSize: rf(14), lineHeight: rf(18), letterSpacing: 0, color: '#fff' }
            : [T.body, { color: '#fff' }]
        }>
          {label}
        </Text>
        <Text style={[T.micro, { color: '#fff', marginTop: 5 }]}>{qualifier}</Text>
        <Text style={[T.h1, { color: '#fff', marginTop: -2 }]}>{amount}</Text>
      </View>
    </AnimatedPressable>
  );
}

const REEL_SECTION_W = W - SP.l * 2;
const REEL_PORTRAIT_GAP = STEAL_GAP;
const REEL_PORTRAIT_W = (REEL_SECTION_W - REEL_PORTRAIT_GAP) / 2; // 2-up row
const REEL_PORTRAIT_H = Math.round(REEL_PORTRAIT_W * 1.6); // portrait cards, 2-up
const REEL_FEATURE_IMAGE_W = STEAL_COL_W;
const REEL_FEATURE_H = Math.round(STEAL_COL_W * 1.25); // top-2 editorial cards bumped up
// The four editorial images and the four preview clips are CMS sections now
// (`home.reels_features`, `home.reels_previews`). Exactly two preview tiles render, so exactly
// two clips ship per gender — a third entry once sat in each array with no render site and no
// nav path able to reach it, costing 11 MB of APK (female3.mp4 alone was 9.1 MB) for nothing.
// Uploading a clip through the CMS avoids that trade entirely: it is not in the binary at all.

function EditorialReelFeature({ img, reverse, label, title, copy, cta, accent, panelColors, onPress }: {
  img: MediaSource;
  reverse?: boolean;
  label: string;
  title: string;
  copy: string;
  cta: string;
  accent: string;
  panelColors: readonly [string, string];
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{ height: REEL_FEATURE_H, flexDirection: reverse ? 'row-reverse' : 'row', borderWidth: 1, borderColor: C.hairline, backgroundColor: C.white, overflow: 'hidden' }}
    >
      <View style={{ width: REEL_FEATURE_IMAGE_W, height: '100%' }}>
        <CachedImage source={typeof img === 'string' ? { uri: img } : img} style={StyleSheet.absoluteFillObject as any} resizeMode="cover" />
      </View>
      <LinearGradient colors={panelColors} style={{ flex: 1, overflow: 'hidden', padding: SP.m, justifyContent: 'flex-start' }}>
        {/* Giant faded word (its own text, different from the heading) BLEEDING
            off the panel — clipped hard mid-letter, no ellipsis, no shrinking. */}
        <Text
          numberOfLines={1}
          ellipsizeMode="clip"
          style={{ position: 'absolute', bottom: -rf(16), left: -10, width: '160%', fontFamily: 'Inter_900Black', fontSize: rf(74), letterSpacing: -2, color: C.ink, opacity: 0.1, textTransform: 'uppercase' }}
        >
          {title}
        </Text>
        {/* Big black offer number — fully visible (wraps, never cut); only the
            faded background word gets clipped. */}
        <Text
          numberOfLines={2}
          style={{ fontFamily: 'Inter_900Black', fontSize: rf(24), lineHeight: rf(28), letterSpacing: -0.5, color: C.ink, textTransform: 'uppercase' }}
        >
          {label}
        </Text>
        {/* Plain "View" link — sits under the heading, ABOVE the faded word */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: SP.s }}>
          <Text style={[T.button, { color: C.ink, fontSize: rf(14) }]}>View</Text>
          <Feather name="arrow-right" size={14} color={C.ink} />
        </View>
      </LinearGradient>
    </Pressable>
  );
}

/**
 * A muted looping preview tile.
 *
 * `active` is the whole point. Budget SoCs expose only one or two concurrent
 * hardware video decoders; past that Android silently drops to software decoding
 * and burns the same cores the JS thread needs. These two tiles used to call
 * `p.play()` in the initialiser with no pause condition anywhere, so both
 * decoders ran from the moment Home mounted — while scrolled far off-screen, and
 * while the user was over in Reels, Category or the Bag. Nobody ever saw them
 * playing, which is exactly why it went unnoticed.
 */
// `source` is a bundled require() id or `{ uri }` for a clip an admin uploaded — expo-video
// accepts both, so the CMS's hybrid media model needs nothing special here.
function LocalReelPreview({ source, active }: { source: number | { uri: string }; active: boolean }) {
  const player = useVideoPlayer(source, p => {
    p.loop = true;
    p.muted = true;
  });
  useEffect(() => {
    // The player is a native object; guard so a teardown race can't throw.
    try { active ? player.play() : player.pause(); } catch {}
  }, [active, player]);
  return <VideoView player={player} nativeControls={false} contentFit="cover" style={StyleSheet.absoluteFillObject} />;
}

function PortraitReelCard({ img, video, active, label, onPress }: {
  img?: number | { uri: string } | null;
  video?: number | { uri: string } | null;
  active?: boolean;
  label?: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={{ width: REEL_PORTRAIT_W, height: REEL_PORTRAIT_H, overflow: 'hidden', backgroundColor: '#111' }}>
      {/* MOUNT the player only while it is actually playing. It used to render
          <LocalReelPreview> whenever `video` existed and merely pause() it off-screen
          — but a paused expo-video still holds its ExoPlayer + a native surface, and
          Android re-composites that surface on EVERY scroll frame. With Home's
          ScrollView on removeClippedSubviews={false} nothing detaches, so two idle
          decoders sat in the tree hitching the whole page. Unmounting releases both.
          The viewport gate has a full screen of slack, so this remounts well before
          the tile is ever visible. */}
      {active && video ? (
        <LocalReelPreview source={video} active />
      ) : img ? (
        <CachedImage source={img} style={StyleSheet.absoluteFillObject as any} resizeMode="cover" />
      ) : null}
      <LinearGradient colors={['transparent', 'rgba(0,0,0,0.22)']} start={{ x: 0, y: 0.66 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFillObject as any} />
      <View style={{ position: 'absolute', left: 7, bottom: 7 }}>
        <Text style={[T.micro, { color: '#fff', textTransform: 'uppercase', borderBottomWidth: 1, borderBottomColor: '#fff', paddingBottom: 2 }]}>{label ?? 'View'}</Text>
      </View>
    </Pressable>
  );
}

/** Icons for the delivery banner's chips, matched by position. Visual language, not content. */
const REEL_CHIP_ICONS = ['heart', 'map-pin', 'rotate-ccw'] as const;

/** Two hexes from a "#aaa,#bbb" config string, falling back when it is missing or malformed. */
function gradientPair(raw: string, fallback: readonly [string, string]): readonly [string, string] {
  const parts = raw.split(',').map((s) => s.trim());
  const [a, b] = parts;
  const ok = (v: string | undefined): v is string => !!v && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v);
  return ok(a) && ok(b) ? [a, b] : fallback;
}

function ReelDeliveryBanner({ her, section, onPress }: { her: boolean; section: CmsSection; onPress: () => void }) {
  // Light pastel gradients (no dark tones) — dark ink text for legibility.
  const gradient = her
    ? gradientPair(str(section.config, 'gradientHer'), ['#FBDCE9', '#F6C6D9'])
    : gradientPair(str(section.config, 'gradientHim'), ['#DCE9FB', '#C6D9F6']);
  const fg = '#111';
  const divider = 'rgba(0,0,0,0.15)';
  return (
    <Pressable onPress={onPress} style={{ height: 116, borderWidth: 1, borderColor: C.hairline, overflow: 'hidden' }}>
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, padding: 10 }}>
        <View style={{ height: 42, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
            <MaterialCommunityIcons name="timer-outline" size={27} color={fg} />
          </View>
          <View style={{ flex: 1, height: 42, marginLeft: SP.s, justifyContent: 'center' }}>
            <Text style={[T.h3, { fontFamily: 'Inter_900Black', color: fg }]}>{section.title ?? '60-Minute Delivery'}</Text>
            {/* TEMP copy fix-up until the CMS row is updated: the served subtitle
                is the old "Your style. Now, not later." — replaced with a line
                that actually sells the promise. Loose match so punctuation
                variants are caught. */}
            <Text numberOfLines={1} style={[T.micro, { color: 'rgba(0,0,0,0.6)', marginTop: 1 }]}>
              {/not later/i.test(section.subtitle ?? '') ? 'Wear it within the hour' : section.subtitle ?? ''}
            </Text>
          </View>
          <View style={{ height: 42, backgroundColor: '#111', paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Text style={[T.caption, { color: '#fff' }]}>{section.ctaLabel ?? 'SHOP NOW'}</Text>
            <Feather name="arrow-right" size={14} color="#fff" />
          </View>
        </View>

        {/* Chips are CMS items; the icons stay in code, matched by position, because they are
            part of the visual language rather than something worth authoring. */}
        <View style={{ flex: 1, flexDirection: 'row', marginTop: 6, paddingVertical: 4 }}>
          {section.items.map((chip, i) => (
            <View key={chip.key} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2, borderLeftWidth: i ? 1 : 0, borderLeftColor: divider }}>
              <Feather name={(REEL_CHIP_ICONS[i % REEL_CHIP_ICONS.length] ?? 'check') as any} size={10} color={fg} />
              {/* TEMP: server still says "Lightning Fast" — meaningless next to a
                  60-minute headline; Live Tracking is the real value prop. Loose
                  match so punctuation/case variants are caught too. Delete once
                  the CMS row is updated. */}
              <Text numberOfLines={1} style={{ fontFamily: HELV, fontWeight: '400', fontSize: rf(10), color: fg }}>
                {/lightning/i.test(str(chip.content, 'label')) ? 'Live Tracking' : str(chip.content, 'label')}
              </Text>
            </View>
          ))}
        </View>
      </LinearGradient>
    </Pressable>
  );
}

function ReelsForYouSection({ nav, gender, scrollY, focused, features, previews, banner }: {
  nav: any;
  gender: 'her' | 'him';
  scrollY: SharedValue<number>;
  focused: boolean;
  features: CmsSection;
  previews: CmsSection;
  banner: CmsSection;
}) {
  const openReels = () => nav.navigate('ReelsTab');
  const her = gender === 'her';
  // Only two tiles render, so only the first two clips are resolved — the section allows at
  // most two anyway, and pulling more would mount video decoders nothing displays.
  const activeReels = useMemo(
    () => previews.items.slice(0, 2).map((item) => ({
      item,
      source: resolveVideo(item),
      // Still shown while the clip is unmounted. Only an UPLOADED image works here:
      // for a bundled clip resolveMedia falls through to the same assetKey and would
      // hand back the .mp4 itself, which is not a valid image source. Without one the
      // tile is the card's own #111, which is what sits behind the clip anyway.
      poster: item.imageUrl ? resolveMedia(item, IMG.card) : null,
    })),
    [previews.items],
  );
  const featureItems = features.items.slice(0, 2);

  // Viewport gate. The section's own Y is captured on layout, then compared to
  // Home's scroll offset on the UI thread; `runOnJS` fires only on a crossing,
  // not on every scroll frame, so this costs nothing while scrolling past.
  const [inView, setInView] = useState(false);
  const inViewTimer = useRef<any>(null);
  // Defined BEFORE the reaction below — its worklet closure captures this
  // function at render time (defining it after crashed with a TDZ error).
  const setInViewDeferred = (visible: boolean) => {
    if (inViewTimer.current) { clearTimeout(inViewTimer.current); inViewTimer.current = null; }
    if (!visible) { setInView(false); return; }
    // Mount the players ~260ms AFTER the boundary crossing — ExoPlayer
    // creation is a main-thread hit that used to land exactly mid-momentum.
    inViewTimer.current = setTimeout(() => setInView(true), 260);
  };
  const rowY = useSharedValue(Number.MAX_SAFE_INTEGER);
  const rowH = useSharedValue(0);
  useAnimatedReaction(
    () => {
      const top = rowY.value;
      const bottom = top + rowH.value;
      // Tight window: playback starts only when the tiles are ABOUT to enter
      // (~40% of a screen away). The old two-screen look-ahead spun both video
      // decoders up mid-scroll, which was the jerk on approach.
      return bottom > scrollY.value - SCREEN_H * 0.3 && top < scrollY.value + SCREEN_H * 1.4;
    },
    (visible, prev) => { if (visible !== prev) runOnJS(setInViewDeferred)(visible); },
    [],
  );
  const playing = focused && inView;

  // The section root is a DIRECT child of Home's ScrollView content, so its
  // onLayout y is already in content coordinates — no measure() round trip.
  const onSectionLayout = (e: any) => {
    rowY.value = e.nativeEvent.layout.y;
    rowH.value = e.nativeEvent.layout.height;
  };
  const openSelectedReel = (index: number) => {
    const picked = activeReels[index];
    if (!picked) return;
    nav.navigate('ReelsTab', {
      selectedVideo: picked.source,
      selectedIndex: index,
      selectedGender: gender,
      selectionToken: Date.now(),
    });
  };

  // The second editorial card's panel gradient is a per-gender pastel; it is presentation
  // rather than authored content, so it stays here while the card's copy and accent come
  // from the item.
  const secondPanel = her ? (['#FFF8FC', '#F5E5F1'] as const) : (['#F7FAFF', '#DFEAF7'] as const);

  return (
    <View style={{ marginTop: SP.xl, paddingHorizontal: SP.l }} onLayout={onSectionLayout}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SP.m }}>
        <Text style={[T.h2, { textTransform: 'uppercase' }]}>{features.title ?? 'Reels For You'}</Text>
        <Pressable onPress={openReels} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Text style={[T.caption, { color: C.ink }]}>{features.ctaLabel ?? 'View all'}</Text>
          <Feather name="chevron-right" size={15} color={C.ink} />
        </Pressable>
      </View>

      <View style={{ gap: STEAL_GAP }}>
        {featureItems.map((item, i) => {
          const source = resolveMedia(item, IMG.card);
          if (source === null) return null;
          return (
            <EditorialReelFeature
              key={item.key}
              img={source}
              reverse={i === 1}
              label={str(item.content, 'label')}
              title={str(item.content, 'title')}
              copy={str(item.content, 'copy')}
              cta={str(item.content, 'cta')}
              accent={color(item.content, 'accent', '#111111')}
              panelColors={i === 1 ? secondPanel : (['#FFFFFF', '#FFFFFF'] as const)}
              onPress={() => { if (!openLink(nav, item.link)) openReels(); }}
            />
          );
        })}

        {activeReels.length > 0 ? (
          <View style={{ flexDirection: 'row', gap: REEL_PORTRAIT_GAP }}>
            {activeReels.map((reel, i) => (
              <PortraitReelCard
                key={reel.item.key}
                video={reel.source}
                img={reel.poster}
                active={playing}
                onPress={() => openSelectedReel(i)}
              />
            ))}
          </View>
        ) : null}

        {/* Its own page, not the catalog. NOTE this deliberately does NOT call
            openLink first: the banner's authored link IS `{route:'Categories'}`,
            so openLink would succeed and land on the generic catalog — the
            redirect we are removing. The collection page owns this tap. */}
        <ReelDeliveryBanner
          her={her}
          section={banner}
          onPress={() => nav.navigate('Collection', { key: 'sixty-minute' })}
        />
      </View>
    </View>
  );
}

// ─── OCCASION CARD — white product-cutout card with a label below, matching
// the reference shot's "Retro Sneakers / Oversized Sweatshirts" row. Border/
// radius ride the shared gender curve like every other card on Home.
function OccasionCard({ label, img, curveSmStyle, onPress }: {
  label: string;
  img: MediaSource;
  curveSmStyle?: any;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={{ width: OCC_CARD_W }}>
      <View style={[{ width: OCC_CARD_W, height: OCC_CARD_H, backgroundColor: C.white, overflow: 'hidden' }, BORDER(1)]}>
        {/* soft depth behind the cutout so it doesn't float on flat white */}
        <LinearGradient
          colors={['rgba(0,0,0,0.06)', 'rgba(0,0,0,0)']}
          style={StyleSheet.absoluteFillObject}
        />
        {/* product cutout fills the upper area */}
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 10 }}>
          <CachedImage source={typeof img === 'string' ? { uri: img } : img} style={{ width: '88%', height: '95%' }} resizeMode="contain" />
        </View>
        {/* label bar baked into the card, with a go arrow */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.ink, paddingHorizontal: 12, paddingVertical: 10 }}>
          <Text style={[T.caption, { color: C.white }]} numberOfLines={1}>{label}</Text>
          <Feather name="arrow-right" size={15} color={C.white} />
        </View>
      </View>
    </Pressable>
  );
}

// ─── FLASH FIT BUNDLE — a 4-piece "fit" (top / bottom / shoe / accessory) in a
// proper bento grid: the two tall tiles sit diagonally (top-left + bottom-right)
// so the sizes read as intentional, not lopsided. Clean white — a black eyebrow
// chip and gold full-star tiles carry the interest instead of a bg colour.
/**
 * MODULE SCOPE, deliberately. This was declared INSIDE FlashFitBundle, which
 * gave it a new function identity on every render — React compares component
 * types by identity, so it treated each render as a different component and
 * unmounted/remounted all three tiles and their images instead of updating them.
 * FlashFitBundle re-renders on every Home render (its only prop is an inline
 * arrow), so that was three image remounts per Home render.
 */
const FlashTile = React.memo(function FlashTile({ label, img, h, onOpen }: {
  label: string; img: any; h: number; onOpen?: (label: string) => void;
}) {
  const press = useCallback(() => onOpen?.(label), [onOpen, label]);
  return (
    <Pressable onPress={press} style={[{ backgroundColor: '#F4F4F4', height: h, overflow: 'hidden' }, BORDER(1)]}>
      {/* centred heading-style label, no stars */}
      <Text style={[T.h3, { color: C.ink, textAlign: 'center', textTransform: 'uppercase', paddingTop: 12, paddingHorizontal: 8 }]} numberOfLines={1}>{label}</Text>
      {/* image fills the rest of the grey tile — no inner spacing */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <CachedImage source={img} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
      </View>
    </Pressable>
  );
});

function FlashFitBundle({ section, onOpen }: { section: CmsSection; onOpen?: (label: string) => void }) {
  const { gender } = useApp();
  // Right tile = full column height; left-top (t-shirt) is taller than
  // left-bottom (shoe) so the two left tiles are intentionally uneven.
  const GRID_H = Math.round(W * 0.95);             // full height → right (jeans) tile
  const topH = Math.round(GRID_H * 0.56);          // left-top (t-shirt) — the taller one
  const bottomH = GRID_H - topH - SP.s;            // left-bottom (shoe) — the shorter one

  /**
   * The three tiles are the featured DROP's first three members.
   *
   * They used to be CMS items carrying a label and an image and nothing else — a
   * caption reading "Jeans" over stock art, pointing at no product, identical for every
   * shopper and unrelated to anything sellable. The drop is curated in Collections, so
   * that is where this is edited now, and tapping a tile opens the real product.
   */
  const dropSlug = str(section.config, 'collectionSlug');
  const [members, setMembers] = useState<Product[]>([]);
  const [endsAt, setEndsAt] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    if (!dropSlug) { setMembers([]); return; }
    fetchCollection(dropSlug, { gender })
      .then((res) => {
        if (cancelled || res.status !== 'ok') return;
        setMembers(res.collection.products);
        setEndsAt(res.collection.endsAt);
      })
      .catch(() => { if (!cancelled) setMembers([]); });
    return () => { cancelled = true; };
  }, [dropSlug, gender]);

  // The grid has three fixed slots. Fewer than three members leaves the section out
  // entirely rather than reflowing into a layout nobody designed.
  const tiles = members.slice(0, 3);
  if (tiles.length < 3) return null;

  return (
    <View style={{ marginTop: SP.xl, backgroundColor: C.white }}>
      {/* header */}
      <Pressable onPress={() => onOpen?.('Flash Fit')} style={{ paddingHorizontal: SP.l, paddingTop: SP.l }}>
        <Text style={[T.h2, { color: C.ink, textTransform: 'uppercase' }]} numberOfLines={1} adjustsFontSizeToFit>{section.title ?? 'Flash Fit of the Day'}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
          <Text style={[T.caption, { color: C.dim }]}>{section.subtitle ?? ''}</Text>
          <Text style={[T.caption, { color: C.ink, fontFamily: HELV, fontWeight: '700' }]}>{section.ctaLabel ?? ''}</Text>
          <Feather name="chevron-right" size={14} color={C.ink} />
        </View>
      </Pressable>
      {/* bento grid — tall tiles on the diagonal */}
      <View style={{ flexDirection: 'row', gap: SP.s, padding: SP.l }}>
        <View style={{ flex: 1, gap: SP.s }}>
          <FlashTile label={tiles[0]!.name} img={tiles[0]!.img} h={topH} onOpen={onOpen} />
          <FlashTile label={tiles[1]!.name} img={tiles[1]!.img} h={bottomH} onOpen={onOpen} />
        </View>
        <View style={{ flex: 1.35 }}>
          <FlashTile label={tiles[2]!.name} img={tiles[2]!.img} h={GRID_H} onOpen={onOpen} />
        </View>
      </View>
    </View>
  );
}

// ─── PROMO BANNER — auto-advancing strip that cycles through its slides slowly
// and continuously (loops back to the start). Instead of pagination dots it
// shows story-style progress bars: one thin bar per slide, the active one
// filling left-to-right over the slide's duration. Each slide ties back to real
// content already on Home (Steals hero image, delivery hero photo, occasion).
const PROMO_SLIDE_MS = 4500; // how long each banner holds before advancing (slow)

// One progress bar in the story-style indicator row. `done` slides read full,
// the `active` slide fills over PROMO_SLIDE_MS, upcoming slides stay empty.
function PromoProgressBar({ state, progress }: { state: 'done' | 'active' | 'todo'; progress: SharedValue<number> }) {
  const fill = useAnimatedStyle(() => ({
    width: state === 'done' ? '100%' : state === 'active' ? `${progress.value * 100}%` : '0%',
  }));
  return (
    <View style={{ flex: 1, height: 3, backgroundColor: 'rgba(0,0,0,0.12)', overflow: 'hidden', borderRadius: 2 }}>
      <Animated.View style={[{ height: '100%', backgroundColor: C.ink }, fill]} />
    </View>
  );
}

function PromoBanner({ slides, curveSmStyle, onPress }: {
  slides: { id: string; bg: string; title: string; sub: string; cta: string; img: string | number }[];
  curveSmStyle: any;
  onPress: () => void;
}) {
  const [idx, setIdx] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const bw = W - SP.l * 2;
  const progress = useSharedValue(0);

  // Auto-advance: whenever the active slide changes, restart its fill animation
  // and schedule the jump to the next slide (looping back to the first).
  useEffect(() => {
    if (slides.length <= 1) return;
    progress.value = 0;
    progress.value = withTiming(1, { duration: PROMO_SLIDE_MS, easing: Easing.linear });
    const t = setTimeout(() => {
      setIdx((prev) => {
        const next = (prev + 1) % slides.length;
        scrollRef.current?.scrollTo({ x: next * bw, animated: true });
        return next;
      });
    }, PROMO_SLIDE_MS);
    return () => clearTimeout(t);
  }, [idx, slides.length, bw]);

  return (
    <View style={{ marginTop: SP.l, paddingHorizontal: SP.l }}>
      <View>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          // Manual swipe just updates which slide is active — the effect above
          // then restarts the timer/fill from there.
          onMomentumScrollEnd={(e) => setIdx(Math.round(e.nativeEvent.contentOffset.x / bw))}
        >
          {slides.map((s) => (
            <AnimatedPressable
              key={s.id}
              onPress={onPress}
              style={[{ width: bw, height: 112, backgroundColor: s.bg, flexDirection: 'row', overflow: 'hidden' }, BORDER(1), curveSmStyle]}
            >
              <View style={{ flex: 1, padding: SP.m, justifyContent: 'center' }}>
                <Text style={[T.productTitle, { color: '#fff' }]}>{s.title}</Text>
                <Text style={[T.body, { color: 'rgba(255,255,255,0.85)', marginTop: 4 }]}>{s.sub}</Text>
                <View style={{ marginTop: 10, alignSelf: 'flex-start', backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 6 }}>
                  <Text style={[T.button, { color: '#000' }]}>{s.cta} →</Text>
                </View>
              </View>
              <CachedImage source={typeof s.img === 'string' ? { uri: s.img } : s.img} style={{ width: 128, height: '100%' }} resizeMode="cover" />
            </AnimatedPressable>
          ))}
        </ScrollView>
      </View>
      {slides.length > 1 && (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: SP.s }}>
          {slides.map((_, i) => (
            <PromoProgressBar
              key={i}
              progress={progress}
              state={i < idx ? 'done' : i === idx ? 'active' : 'todo'}
            />
          ))}
        </View>
      )}
    </View>
  );
}

// ─── VIBE TILE — Shop-by-Vibe grid card. Same conveyor motion as QuickCat:
// the image wrapper clips its content, the HIM product slides out the left
// edge while the HER product rides in from the right (label matches), all
// scrubbed live by the gender drag.
function VibeTile({ her, him, index, progress, active, curveSmStyle, onPress }: {
  her?: Category;
  him?: Category;
  index: number;
  progress: SharedValue<number>;
  active: 'her' | 'him';
  curveSmStyle: any;
  onPress: (c: Category) => void;
}) {
  const cardW = (W - SP.l * 2 - SP.s * 3) / 4;
  const imgW = cardW * 0.85;
  const himStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -imgW * progress.value }],
  }));
  const herStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: imgW * (1 - progress.value) }],
  }));
  // Labels blur/unblur in place (no movement) — see QuickCat for the trick.
  const ink = C.ink;
  const inkClear = ink + '00';
  // Sequenced, non-overlapping: over the FIRST half of the drag the outgoing
  // label dissolves to a full blur (glyph fades to transparent so only its
  // blurred shadow remains) and disappears; over the SECOND half the incoming
  // label appears as a blur smear and sharpens. Never both readable at once.
  const himLblStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: interpolate(p, [0, 0.3, 0.5, 1], [1, 1, 0, 0], 'clamp'),
      color: interpolateColor(p, [0, 0.25, 1], [ink, inkClear, inkClear]),
      textShadowRadius: interpolate(p, [0, 0.35, 1], [0, 10, 10], 'clamp'),
    };
  });
  const herLblStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: interpolate(p, [0, 0.5, 0.65, 1], [0, 0, 1, 1], 'clamp'),
      color: interpolateColor(p, [0, 0.75, 1], [inkClear, inkClear, ink]),
      textShadowRadius: interpolate(p, [0, 0.6, 1], [10, 10, 0], 'clamp'),
    };
  });
  const cat = (active === 'her' ? her : him) ?? her ?? him;
  if (!cat) return null;
  const center = { alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <Pressable onPress={() => onPress(cat)} style={{ width: cardW, marginBottom: SP.xl, alignItems: 'center' }}>
      <FadeInUp delay={index * 40}>
        {/* Image — overflows above the card; the wrapper clips the conveyor */}
        <View style={{ alignItems: 'center', zIndex: 2 }}>
          <View style={{ width: imgW, height: imgW, marginBottom: -cardW * 0.3, overflow: 'hidden' }}>
            {him && (
              <Animated.View style={[StyleSheet.absoluteFillObject, himStyle]}>
                <CachedImage source={him.img} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
              </Animated.View>
            )}
            {her && (
              <Animated.View style={[StyleSheet.absoluteFillObject, herStyle]}>
                <CachedImage source={her.img} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
              </Animated.View>
            )}
          </View>
        </View>
        {/* Card body */}
        <Animated.View style={[{
          width: cardW,
          paddingTop: cardW * 0.35,
          paddingBottom: SP.s,
          alignItems: 'center',
          backgroundColor: C.white,
        }, BORDER(1), curveSmStyle]}>
          <View style={[{ width: cardW, height: 12 }, center]}>
            {him && (
              <Animated.Text numberOfLines={1} style={[T.micro, { position: 'absolute', left: 0, right: 0, textAlign: 'center', color: C.ink, textShadowColor: ink, textShadowOffset: { width: 0, height: 0 } }, himLblStyle]}>
                {him.label}
              </Animated.Text>
            )}
            {her && (
              <Animated.Text numberOfLines={1} style={[T.micro, { position: 'absolute', left: 0, right: 0, textAlign: 'center', color: C.ink, textShadowColor: ink, textShadowOffset: { width: 0, height: 0 } }, herLblStyle]}>
                {her.label}
              </Animated.Text>
            )}
          </View>
          <Text style={[T.micro, { marginTop: 2 }]}>{`0${index + 1}`}</Text>
        </Animated.View>
      </FadeInUp>
    </Pressable>
  );
}
