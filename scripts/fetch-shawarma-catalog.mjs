#!/usr/bin/env node
/**
 * Fetches the complete Shawarma House (order.shawarmahouse.com.sa) menu catalog,
 * store settings, branches, categories, items (active + full Solo API),
 * resolved modifier groups & add-ons, allergens, nutrition, Arabic & English URLs,
 * CMS pages, and coupons into a single RAG-ready JSON file.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const OUTPUT_PATH = path.join(PROJECT_ROOT, "data", "shawarma-house-catalog.json");

const SITE_ORIGIN = "https://order.shawarmahouse.com.sa";
const API_BASE = "https://api.solo.skylinedynamics.com";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

/**
 * Exact replica of order.shawarmahouse.com.sa's Nuxt `slugify` method.
 */
function slugify(...args) {
  const out = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] != null) {
      out[i] = args[i].toString().replace("-", "").replace("/", "");
    }
  }
  return out.join("-").split(" ").join("-").toLowerCase();
}

function buildCategoryUrls(categoryId, nameAr, nameEn) {
  const canonicalSlug = `-${categoryId}`;
  const slugAr = slugify(nameAr || undefined, categoryId);
  const slugEn = slugify(nameEn || undefined, categoryId);
  return {
    canonical_relative_url: `/menu/${canonicalSlug}`,
    canonical_url: `${SITE_ORIGIN}/menu/${canonicalSlug}`,
    relative_url_ar: `/menu/${encodeURIComponent(slugAr)}`,
    relative_url_en: `/menu/${encodeURIComponent(slugEn)}`,
    url_ar: `${SITE_ORIGIN}/menu/${encodeURIComponent(slugAr)}`,
    url_en: `${SITE_ORIGIN}/menu/${encodeURIComponent(slugEn)}`,
    readable_url_ar: `${SITE_ORIGIN}/menu/${slugAr}`,
    readable_url_en: `${SITE_ORIGIN}/menu/${slugEn}`,
  };
}

function buildItemUrls(categoryId, categoryNameAr, categoryNameEn, itemId, nameAr, nameEn) {
  const canonicalCatSlug = `-${categoryId}`;
  const catSlugAr = slugify(categoryNameAr || undefined, categoryId);
  const catSlugEn = slugify(categoryNameEn || undefined, categoryId);

  const itemSlugAr = slugify(itemId, nameAr || nameEn || "");
  const itemSlugEn = slugify(itemId, nameEn || nameAr || "");

  const encodedItemAr = encodeURIComponent(itemSlugAr);
  const encodedItemEn = encodeURIComponent(itemSlugEn);

  return {
    relative_url_ar: `/menu/${canonicalCatSlug}/${encodedItemAr}`,
    relative_url_en: `/menu/${canonicalCatSlug}/${encodedItemEn}`,
    url_ar: `${SITE_ORIGIN}/menu/${canonicalCatSlug}/${encodedItemAr}`,
    url_en: `${SITE_ORIGIN}/menu/${canonicalCatSlug}/${encodedItemEn}`,
    readable_url_ar: `${SITE_ORIGIN}/menu/${canonicalCatSlug}/${itemSlugAr}`,
    readable_url_en: `${SITE_ORIGIN}/menu/${canonicalCatSlug}/${itemSlugEn}`,
    category_url: `${SITE_ORIGIN}/menu/${canonicalCatSlug}`,
    category_url_ar: `${SITE_ORIGIN}/menu/${encodeURIComponent(catSlugAr)}`,
    category_url_en: `${SITE_ORIGIN}/menu/${encodeURIComponent(catSlugEn)}`,
  };
}

function parseNutritionFromText(textAr, textEn, calorieCount, caloriesRaw) {
  const combined = `${textEn || ""} ${textAr || ""}`;
  let parsedCalories = null;
  const calMatch = combined.match(/([\d,]+)\s*(?:kcal|cal|calories|سعرة|سعره|سعرات)/i);
  if (calMatch) {
    const n = Number(calMatch[1].replace(/,/g, ""));
    if (Number.isFinite(n) && n > 0) parsedCalories = n;
  }

  let proteinG = null;
  const pMatch = combined.match(/\bP\s*[:=]?\s*([\d.]+)\s*g/i);
  if (pMatch) proteinG = Number(pMatch[1]);

  let carbsG = null;
  const cMatch = combined.match(/\bC\s*[:=]?\s*([\d.]+)\s*g/i);
  if (cMatch) carbsG = Number(cMatch[1]);

  let fatG = null;
  const fMatch = combined.match(/\bF\s*[:=]?\s*([\d.]+)\s*g/i);
  if (fMatch) fatG = Number(fMatch[1]);

  const effectiveCalories =
    calorieCount && Number(calorieCount) > 0
      ? Number(calorieCount)
      : parsedCalories;

  return {
    calorie_count: calorieCount ?? 0,
    calories_raw: caloriesRaw ?? null,
    effective_calories: effectiveCalories,
    protein_g: proteinG,
    carbs_g: carbsG,
    fat_g: fatG,
  };
}

async function fetchJson(url, headers) {
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

async function fetchAllApiItems(appKey, acceptLanguage) {
  const headers = {
    "Solo-App": appKey,
    Accept: "application/vnd.api+json, application/json",
    "Accept-Language": acceptLanguage,
    Origin: SITE_ORIGIN,
    Referer: `${SITE_ORIGIN}/`,
    "User-Agent": USER_AGENT,
  };

  const first = await fetchJson(`${API_BASE}/items?page=1`, headers);
  const all = [...(first.data || [])];
  const totalPages = first.meta?.pagination?.total_pages || 1;

  for (let page = 2; page <= totalPages; page++) {
    const next = await fetchJson(`${API_BASE}/items?page=${page}`, headers);
    if (Array.isArray(next.data)) {
      all.push(...next.data);
    }
  }
  return all;
}

function buildRagTextAr(item) {
  const lines = [];
  lines.push(`الصنف: ${item.name.ar || item.name.en} (${item.name.en || ""})`);
  lines.push(`القسم: ${item.category_name.ar || item.category_name.en}`);
  lines.push(`السعر: ${item.price_sar} ريال سعودي`);
  if (item.description.ar) lines.push(`الوصف: ${item.description.ar}`);
  if (item.nutrition.effective_calories) {
    const macros = [
      item.nutrition.protein_g != null ? `بروتين ${item.nutrition.protein_g} جم` : null,
      item.nutrition.carbs_g != null ? `كربوهيدرات ${item.nutrition.carbs_g} جم` : null,
      item.nutrition.fat_g != null ? `دهون ${item.nutrition.fat_g} جم` : null,
    ].filter(Boolean);
    lines.push(
      `السعرات الحرارية: ${item.nutrition.effective_calories} سعرة${macros.length ? ` (${macros.join(" | ")})` : ""}`,
    );
  }
  if (item.allergens.length > 0) {
    lines.push(
      `مسببات الحساسية: ${item.allergens.map((a) => a.name_ar || a.name_en).join("، ")}`,
    );
  }
  if (item.modifier_groups.length > 0) {
    const grpParts = item.modifier_groups.map((g) => {
      const req = g.required ? `إجباري (${g.min_select}-${g.max_select})` : `اختياري (حتى ${g.max_select})`;
      const opts = g.options
        .map((o) => {
          const priceStr = o.price_sar > 0 ? ` +${o.price_sar} ريال` : " مجاني";
          return `${o.name_ar || o.name_en}${priceStr}`;
        })
        .join("، ");
      return `${g.name.ar || g.name.en} [${req}]: ${opts}`;
    });
    lines.push(`الخيارات والإضافات: ${grpParts.join(" ؛ ")}`);
  }
  lines.push(`الرابط: ${item.urls.url_ar}`);
  return lines.join("\n");
}

function buildRagTextEn(item) {
  const lines = [];
  lines.push(`Item: ${item.name.en || item.name.ar} (${item.name.ar || ""})`);
  lines.push(`Category: ${item.category_name.en || item.category_name.ar}`);
  lines.push(`Price: ${item.price_sar} SAR`);
  if (item.description.en) lines.push(`Description: ${item.description.en}`);
  if (item.nutrition.effective_calories) {
    const macros = [
      item.nutrition.protein_g != null ? `Protein ${item.nutrition.protein_g}g` : null,
      item.nutrition.carbs_g != null ? `Carbs ${item.nutrition.carbs_g}g` : null,
      item.nutrition.fat_g != null ? `Fat ${item.nutrition.fat_g}g` : null,
    ].filter(Boolean);
    lines.push(
      `Calories: ${item.nutrition.effective_calories} kcal${macros.length ? ` (${macros.join(" | ")})` : ""}`,
    );
  }
  if (item.allergens.length > 0) {
    lines.push(
      `Allergens: ${item.allergens.map((a) => a.name_en || a.name_ar).join(", ")}`,
    );
  }
  if (item.modifier_groups.length > 0) {
    const grpParts = item.modifier_groups.map((g) => {
      const req = g.required ? `Required (${g.min_select}-${g.max_select})` : `Optional (up to ${g.max_select})`;
      const opts = g.options
        .map((o) => {
          const priceStr = o.price_sar > 0 ? ` (+${o.price_sar} SAR)` : " (Free)";
          return `${o.name_en || o.name_ar}${priceStr}`;
        })
        .join(", ");
      return `${g.name.en || g.name.ar} [${req}]: ${opts}`;
    });
    lines.push(`Options & Add-ons: ${grpParts.join("; ")}`);
  }
  lines.push(`URL: ${item.urls.url_en}`);
  return lines.join("\n");
}

async function main() {
  console.log("1/5 Fetching Shawarma House SSR HTML from", SITE_ORIGIN);
  const htmlRes = await fetch(`${SITE_ORIGIN}/`, {
    headers: { "User-Agent": USER_AGENT },
  });
  if (!htmlRes.ok) {
    throw new Error(`Failed to fetch storefront HTML: HTTP ${htmlRes.status}`);
  }
  const html = await htmlRes.text();
  const nuxtMatch = html.match(/window\.__NUXT__=(\(function\([\s\S]*?\)\));<\/script>/);
  if (!nuxtMatch) {
    throw new Error("Could not locate window.__NUXT__ payload in HTML");
  }
  const nuxt = Function(`return ${nuxtMatch[1]}`)();

  const appSettings = nuxt.state?.app?.settings?.attributes || {};
  const appKey = appSettings.key;
  const conceptObj = nuxt.state?.concept?.concept || {};
  const conceptAttrs = conceptObj.attributes || {};
  const ssrCategories = nuxt.state?.concept?.categoryItems || [];
  const ssrModifierGroups = nuxt.state?.concept?.modifierGroups || [];
  const ssrModifiers = nuxt.state?.concept?.modifiers || [];
  const ssrAllergens = nuxt.state?.concept?.allergens || [];

  console.log(
    `   SSR extracted: appKey=${appKey}, categories=${ssrCategories.length}, modGroups=${ssrModifierGroups.length}, modifiers=${ssrModifiers.length}, allergens=${ssrAllergens.length}`,
  );

  const apiHeaders = {
    "Solo-App": appKey,
    Accept: "application/vnd.api+json, application/json",
    Origin: SITE_ORIGIN,
    Referer: `${SITE_ORIGIN}/`,
    "User-Agent": USER_AGENT,
  };

  console.log("2/5 Fetching branches (/locations), CMS pages (/cms/pages), and coupons (/coupons)...");
  const [locationsRes, cmsRes, couponsRes] = await Promise.all([
    fetchJson(`${API_BASE}/locations?limit=999`, apiHeaders),
    fetchJson(`${API_BASE}/cms/pages?page=1`, apiHeaders).catch(() => ({ data: [] })),
    fetchJson(`${API_BASE}/coupons`, apiHeaders).catch(() => ({ data: [] })),
  ]);

  const rawLocations = locationsRes.data || [];
  const branchById = new Map();
  const branches = rawLocations.map((loc) => {
    const a = loc.attributes || {};
    const id = Number(loc.id);
    const nameAr = a["name-translations"]?.["ar-sa"] || a.name || "";
    const nameEn = a["name-translations"]?.["en-us"] || a.name || "";
    const entry = {
      id,
      code: a.code || null,
      status: a.status || null,
      name: { ar: nameAr, en: nameEn },
      address: {
        line1: a.line1 || null,
        line2: a.line2 || null,
        country: a.country || null,
      },
      coordinates: {
        lat: a.lat != null ? Number(a.lat) : null,
        long: a.long != null ? Number(a.long) : null,
        google_maps_url:
          a.lat != null && a.long != null
            ? `https://www.google.com/maps?q=${a.lat},${a.long}`
            : null,
      },
      contact: {
        telephone: a.telephone || null,
        email: a.email || null,
      },
      image_url: a["image-uri"] || null,
      services: {
        delivery_enabled: Boolean(a["delivery-enabled"]),
        pickup_enabled: Boolean(a["pickup-enabled"]),
        drive_thru_enabled: Boolean(a["is-drive-thru-enabled"]),
        curbside_enabled: Boolean(a["curbside-enabled"]),
      },
      status_flags: {
        open_24_hours: Boolean(a["open-24-hours"]),
        is_open: Boolean(a["is-open"]),
        is_open_deliver: Boolean(a["is-open-deliver"]),
        is_open_pickup: Boolean(a["is-open-pickup"]),
      },
      delivery_info: {
        delivery_charge_sar: a["delivery-charge"] ?? null,
        delivery_charge_per_km_sar: a["delivery-charge-per-km"] ?? null,
        delivery_maximum_distance_km: a["delivery-maximum-distance"] ?? null,
        promised_time_delta_minutes: a["promised-time-delta"] ?? null,
        delivery_area: a["delivery-area"] ?? null,
      },
      payments: {
        allowed_payments_deliver: a["allowed-payments-deliver"] || null,
        allowed_payments_pickup: a["allowed-payments-pickup"] || null,
      },
      opening_hours: a["opening-hours"] || null,
      opening_hours_deliver: a["opening-hours-deliver"] || null,
      opening_hours_pickup: a["opening-hours-pickup"] || null,
      orders_count: a.ordersCount ?? null,
      created_at: a["created-at"] || null,
      updated_at: a["updated-at"] || null,
    };
    branchById.set(id, entry);
    return entry;
  });

  console.log(`   Branches fetched: ${branches.length}`);

  console.log("3/5 Fetching all paginated Solo API /items in Arabic (ar-SA) and English (en-US)...");
  const [apiItemsAr, apiItemsEn] = await Promise.all([
    fetchAllApiItems(appKey, "ar-SA"),
    fetchAllApiItems(appKey, "en-US"),
  ]);
  console.log(`   Solo API items fetched: ar=${apiItemsAr.length}, en=${apiItemsEn.length}`);

  const apiItemArById = new Map(apiItemsAr.map((x) => [Number(x.id), x]));
  const apiItemEnById = new Map(apiItemsEn.map((x) => [Number(x.id), x]));

  // Lookup maps for allergens, modifier groups, and modifiers
  const allergenById = new Map();
  const allergensList = ssrAllergens.map((al) => {
    const id = Number(al.id);
    const a = al.attributes || {};
    const entry = {
      id,
      name_ar: a.name?.["ar-sa"] || "",
      name_en: a.name?.["en-us"] || "",
      icon_url_ar: a.icon?.["ar-sa"] || null,
      icon_url_en: a.icon?.["en-us"] || null,
    };
    allergenById.set(id, entry);
    return entry;
  });

  const modifierById = new Map();
  const modifiersList = ssrModifiers.map((mod) => {
    const id = Number(mod.id);
    const a = mod.attributes || {};
    const entry = {
      id,
      code: a.code || null,
      display_order: a["display-order"] ?? 0,
      name_ar: a.name?.["ar-sa"] || "",
      name_en: a.name?.["en-us"] || "",
      image_url: a["image-uri"] || null,
      price_sar: a.price ?? 0,
      calorie_count: a["calorie-count"] ?? 0,
      min: a.minimum ?? 0,
      max: a.maximum ?? 1,
      enabled: Boolean(a.enabled),
      excluded_location_ids: a["excluded-locations"] || [],
      location_prices: a.prices || [],
      custom_fields: a["custom-fields"] || {},
    };
    modifierById.set(id, entry);
    return entry;
  });

  const modGroupById = new Map();
  const modifierGroupsList = ssrModifierGroups.map((mg) => {
    const id = Number(mg.id);
    const a = mg.attributes || {};
    const entry = {
      id,
      code: a.code && a.code !== "null" ? a.code : null,
      label: a.label || "",
      type: a.type || null,
      display_order: a["display-order"] ?? 0,
      name_ar: a.name?.["ar-sa"] || "",
      name_en: a.name?.["en-us"] || "",
      image_url: a["image-uri"] || null,
      minimum: a.minimum ?? 0,
      maximum: a.maximum ?? 1,
      enabled: Boolean(a.enabled),
      visibility_config: a["visibility-config"] ?? null,
      modifier_ids: a.modifiers || [],
      exclude_modifier_ids: a["exclude-modifiers"] || [],
      default_modifier_ids: a["default-modifiers"] || [],
      excluded_location_ids: a["excluded-locations"] || [],
      custom_fields: a["custom-fields"] || {},
    };
    modGroupById.set(id, entry);
    return entry;
  });

  const resolveBranches = (ids) =>
    (ids || []).map((locId) => {
      const b = branchById.get(Number(locId));
      return b
        ? { id: b.id, name_ar: b.name.ar, name_en: b.name.en }
        : { id: Number(locId), name_ar: null, name_en: null };
    });

  console.log("4/5 Resolving all categories, active menu items, modifiers, allergens, and URLs...");
  const categories = [];
  const activeItems = [];
  const activeItemIds = new Set();
  const categoryById = new Map();

  for (const rawCat of ssrCategories) {
    const catId = Number(rawCat.id);
    const catMeta = rawCat.attributes?.category || {};
    const rawItems = rawCat.attributes?.items || [];

    const catNameAr = catMeta.name?.["ar-sa"] || "";
    const catNameEn = catMeta.name?.["en-us"] || "";
    const catDescAr = catMeta.description?.["ar-sa"] || "";
    const catDescEn = catMeta.description?.["en-us"] || "";
    const catUrls = buildCategoryUrls(catId, catNameAr, catNameEn);

    const catEntry = {
      id: catId,
      code: catMeta.code || null,
      display_order: catMeta["display-order"] ?? 0,
      name: { ar: catNameAr, en: catNameEn },
      description: { ar: catDescAr, en: catDescEn },
      image_url: catMeta["image-uri"] || null,
      enabled: catMeta.enabled != null ? Boolean(catMeta.enabled) : true,
      urls: catUrls,
      excluded_locations: resolveBranches(catMeta["excluded-locations"]),
      timed_events: catMeta["timed-events"] || [],
      item_count: rawItems.length,
      item_ids: rawItems.map((i) => Number(i.id)),
      custom_fields: catMeta["custom-fields"] || {},
    };
    categories.push(catEntry);
    categoryById.set(catId, catEntry);

    for (const rawItem of rawItems) {
      const itemId = Number(rawItem.id);
      activeItemIds.add(itemId);

      const apiAr = apiItemArById.get(itemId)?.attributes || {};
      const apiEn = apiItemEnById.get(itemId)?.attributes || {};

      const nameAr = rawItem.name?.["ar-sa"] || apiAr.name || "";
      const nameEn = rawItem.name?.["en-us"] || apiEn.name || "";
      const descAr = rawItem.description?.["ar-sa"] || apiAr.description || "";
      const descEn = rawItem.description?.["en-us"] || apiEn.description || "";

      const resolvedAllergens = (rawItem.allergens || []).map((alId) => {
        const found = allergenById.get(Number(alId));
        return found || { id: Number(alId), name_ar: null, name_en: null, icon_url_ar: null, icon_url_en: null };
      });

      const resolvedModifierGroups = (rawItem["modifier-groups"] || [])
        .map((itemMg) => {
          const mgId = Number(itemMg.id);
          const groupMeta = modGroupById.get(mgId);
          const excludedSet = new Set([
            ...(itemMg["excluded-modifiers"] || []),
            ...(itemMg["exclude-modifiers"] || []),
            ...(groupMeta?.exclude_modifier_ids || []),
          ].map(Number));
          const defaultSet = new Set([
            ...(itemMg["default-modifiers"] || []),
            ...(groupMeta?.default_modifier_ids || []),
          ].map(Number));

          // Combine explicit item-level modifiers with group-level modifier IDs if item-level list is empty
          const itemModList = Array.isArray(itemMg.modifiers) && itemMg.modifiers.length > 0
            ? itemMg.modifiers
            : (groupMeta?.modifier_ids || []).map((id) => ({ id, "default-count": 0, "excluded-locations": [] }));

          const options = itemModList
            .filter((im) => !excludedSet.has(Number(im.id)))
            .map((im) => {
              const modId = Number(im.id);
              const modMeta = modifierById.get(modId);
              const priceOverride = im.price != null ? im.price : modMeta?.price_sar ?? 0;
              return {
                id: modId,
                code: modMeta?.code || null,
                name: {
                  ar: modMeta?.name_ar || "",
                  en: modMeta?.name_en || "",
                },
                name_ar: modMeta?.name_ar || "",
                name_en: modMeta?.name_en || "",
                price_sar: priceOverride,
                base_price_sar: modMeta?.price_sar ?? 0,
                calorie_count: modMeta?.calorie_count ?? 0,
                min: im.min ?? modMeta?.min ?? 0,
                max: im.max ?? modMeta?.max ?? 1,
                default_count: im["default-count"] ?? 0,
                is_default: defaultSet.has(modId) || (im["default-count"] ?? 0) > 0,
                enabled: modMeta ? modMeta.enabled : true,
                display_order: modMeta?.display_order ?? 0,
                image_url: modMeta?.image_url || null,
                location_prices: modMeta?.location_prices || [],
                excluded_locations: resolveBranches(
                  im["excluded-locations"]?.length
                    ? im["excluded-locations"]
                    : modMeta?.excluded_location_ids,
                ),
              };
            })
            .sort((a, b) => a.display_order - b.display_order);

          const minSelect = itemMg.min ?? groupMeta?.minimum ?? 0;
          const maxSelect = itemMg.max ?? groupMeta?.maximum ?? 1;

          return {
            group_id: mgId,
            code: groupMeta?.code || null,
            type: groupMeta?.type || null,
            name: {
              ar: groupMeta?.name_ar || "",
              en: groupMeta?.name_en || "",
            },
            display_order: itemMg["display-order"] ?? groupMeta?.display_order ?? 0,
            required: minSelect > 0,
            min_select: minSelect,
            max_select: maxSelect,
            free_modifiers_count: itemMg["free-modifiers-count"] ?? 0,
            visibility_config: itemMg["visibility-config"] ?? groupMeta?.visibility_config ?? null,
            default_modifier_ids: [...defaultSet],
            excluded_modifier_ids: [...excludedSet],
            excluded_locations: resolveBranches(itemMg["excluded-locations"]),
            options,
          };
        })
        .sort((a, b) => a.display_order - b.display_order);

      const nutrition = parseNutritionFromText(
        descAr,
        descEn,
        rawItem["calorie-count"] ?? apiAr["calorie-count"] ?? 0,
        rawItem.calories ?? apiAr.calories ?? null,
      );

      const urls = buildItemUrls(catId, catNameAr, catNameEn, itemId, nameAr, nameEn);

      const resolvedItem = {
        id: itemId,
        code: rawItem.code || apiAr.code || null,
        barcode: rawItem.barcode ?? apiAr.barcode ?? null,
        category_id: catId,
        parent_category_id: rawItem["parent-category-id"] ?? null,
        category_name: { ar: catNameAr, en: catNameEn },
        display_order: rawItem["display-order"] ?? 0,
        name: { ar: nameAr, en: nameEn },
        description: { ar: descAr, en: descEn },
        image_url: rawItem["image-uri"] || apiAr["image-uri"] || null,
        urls,
        price_sar: rawItem.price ?? apiAr.price ?? 0,
        original_price_sar: rawItem["original-price"] ?? apiAr["original-price"] ?? rawItem.price ?? 0,
        list_price_sar: rawItem["list-price"] ?? apiAr["list-price"] ?? 0,
        loyalty_points_price: apiAr["loyalty-points-price"] ?? 0,
        reward_item_id: apiAr["reward-item-id"] ?? null,
        reward_item_points: apiAr["reward-item-points"] ?? 0,
        location_prices: rawItem.prices || apiAr.prices || [],
        nutrition: {
          ...nutrition,
          serving_size_persons: rawItem["person-count-per-serving"] ?? 1,
        },
        availability: {
          enabled: Boolean(rawItem.enabled),
          is_in_active_menu: true,
          is_hidden_from_menu: Boolean(rawItem["is-hidden-from-menu"]),
          available_for_delivery: !rawItem["disable-for-delivery"],
          available_for_pickup: !rawItem["disable-for-pickup"],
          excluded_apps: rawItem["excluded-apps"] || [],
          excluded_locations: resolveBranches(rawItem["excluded-locations"]),
          out_of_stock_locations: resolveBranches(rawItem["out-of-stock-locations"]),
          preparation_time_minutes: rawItem["preparation-time"] ?? apiAr["preparation-time"] ?? 0,
          has_timed_event: Boolean(rawItem["has-timed-event"]),
        },
        flags: {
          is_customizable: Boolean(rawItem["is-customizable"]),
          must_be_customized: Boolean(rawItem["must-be-customized"]),
          is_combo: Boolean(rawItem["is-combo"]),
          recommended_combo_id: rawItem["recommended-combo-id"] ?? apiAr["recommended-combo-id"] ?? null,
          is_promo: Boolean(apiAr["is-promo"]),
          is_featured: Boolean(apiAr["is-featured"]),
          is_discount_allowed: Boolean(rawItem["is-discount-allowed"]),
          is_favouritable: Boolean(rawItem["is-favouritable"]),
          is_reorderable: Boolean(rawItem["is-reorderable"]),
          is_saudi_dish: Boolean(rawItem["is-saudi-dish"]),
          is_saudi_ingredients: Boolean(rawItem["is-saudi-ingredients"]),
        },
        rating: {
          average_rating: null,
          reviews_count: null,
          items_sold: apiAr["items-sold"] ?? null,
          favorite: Boolean(rawItem.favorite ?? apiAr.favorite),
          platform_note:
            "order.shawarmahouse.com.sa (Foodics Online / Solo) does not expose public per-item star ratings or text reviews.",
        },
        allergens: resolvedAllergens,
        ingredients: rawItem.ingredients || [],
        modifier_groups: resolvedModifierGroups,
        timestamps: {
          created_at: apiAr["created-at"] || null,
          updated_at: apiAr["updated-at"] || null,
        },
        custom_fields: rawItem["custom-fields"] || {},
      };

      resolvedItem.rag_text_ar = buildRagTextAr(resolvedItem);
      resolvedItem.rag_text_en = buildRagTextEn(resolvedItem);

      activeItems.push(resolvedItem);
    }
  }

  // Also capture any extra items from Solo /items API not present in the active storefront menu
  const additionalCatalogItems = [];
  for (const apiItem of apiItemsAr) {
    const itemId = Number(apiItem.id);
    if (activeItemIds.has(itemId)) continue;
    const aAr = apiItem.attributes || {};
    const aEn = apiItemEnById.get(itemId)?.attributes || {};
    const catId = aAr["category-id"] ?? null;
    const cat = catId ? categoryById.get(Number(catId)) : null;

    const nameAr = aAr.name || "";
    const nameEn = aEn.name || "";
    const descAr = aAr.description || "";
    const descEn = aEn.description || "";
    const nutrition = parseNutritionFromText(
      descAr,
      descEn,
      aAr["calorie-count"] ?? 0,
      aAr.calories ?? null,
    );
    const urls = catId
      ? buildItemUrls(catId, cat?.name.ar || "", cat?.name.en || "", itemId, nameAr, nameEn)
      : null;

    additionalCatalogItems.push({
      id: itemId,
      code: aAr.code || null,
      barcode: aAr.barcode ?? null,
      category_id: catId,
      category_name: cat ? cat.name : { ar: null, en: null },
      display_order: aAr["display-order"] ?? 0,
      name: { ar: nameAr, en: nameEn },
      description: { ar: descAr, en: descEn },
      image_url: aAr["image-uri"] || null,
      urls,
      price_sar: aAr.price ?? 0,
      original_price_sar: aAr["original-price"] ?? aAr.price ?? 0,
      list_price_sar: aAr["list-price"] ?? 0,
      loyalty_points_price: aAr["loyalty-points-price"] ?? 0,
      reward_item_id: aAr["reward-item-id"] ?? null,
      reward_item_points: aAr["reward-item-points"] ?? 0,
      nutrition: {
        ...nutrition,
        serving_size_persons: aAr["person-count-per-serving"] ?? 1,
      },
      availability: {
        enabled: Boolean(aAr.enabled),
        is_in_active_menu: false,
        is_hidden_from_menu: Boolean(aAr["is-hidden-from-menu"]),
        available_for_delivery: !aAr["disable-for-delivery"],
        available_for_pickup: !aAr["disable-for-pickup"],
        preparation_time_minutes: aAr["preparation-time"] ?? 0,
        has_timed_event: Boolean(aAr["has-timed-event"]),
      },
      flags: {
        is_customizable: Boolean(aAr["is-customizable"]),
        must_be_customized: Boolean(aAr["must-be-customized"]),
        is_combo: Boolean(aAr["is-combo"]),
        recommended_combo_id: aAr["recommended-combo-id"] ?? null,
        is_promo: Boolean(aAr["is-promo"]),
        is_featured: Boolean(aAr["is-featured"]),
        is_discount_allowed: Boolean(aAr["is-discount-allowed"]),
        is_favouritable: Boolean(aAr["is-favouritable"]),
        is_reorderable: Boolean(aAr["is-reorderable"]),
        is_saudi_dish: Boolean(aAr["is-saudi-dish"]),
        is_saudi_ingredients: Boolean(aAr["is-saudi-ingredients"]),
      },
      rating: {
        average_rating: null,
        reviews_count: null,
        items_sold: aAr["items-sold"] ?? null,
        favorite: Boolean(aAr.favorite),
      },
      timestamps: {
        created_at: aAr["created-at"] || null,
        updated_at: aAr["updated-at"] || null,
      },
    });
  }

  const cmsPages = (cmsRes.data || []).map((p) => ({
    id: Number(p.id),
    label: p.attributes?.label || "",
    title: {
      ar: p.attributes?.title?.["ar-sa"] || "",
      en: p.attributes?.title?.["en-us"] || "",
    },
    url: p.attributes?.url || null,
    type: p.attributes?.type || null,
  }));

  const coupons = (couponsRes.data || []).map((c) => ({
    id: c.id,
    attributes: c.attributes || {},
  }));

  const store = {
    brand_name: {
      ar: "بيت الشاورما",
      en: "Shawarma House",
    },
    concept_id: Number(conceptObj.id || 0),
    app_label: appSettings.label || null,
    website_url: SITE_ORIGIN,
    logo_url: appSettings["logo-uri"] || conceptAttrs["logo-uri"] || null,
    theme: {
      primary_color: "#f3611e",
      raw_theme: appSettings.theme || null,
    },
    country: conceptAttrs.country || "SA",
    languages: {
      primary: conceptAttrs["primary-language"] || "ar-sa",
      secondary: conceptAttrs["secondary-language"] || "en-us",
      all: conceptAttrs.languages || ["ar-sa", "en-us"],
    },
    currency: {
      code: conceptAttrs["currency-code"] || "SAR",
      symbol: conceptAttrs["currency-symbol"] || "SAR",
      translations: conceptAttrs["currency-symbol-translations"] || null,
      decimal_places: conceptAttrs["decimal-places"] ?? 2,
    },
    vat: {
      vat_rate_percent: conceptAttrs["vat-rate"] ?? 15,
      vat_type: conceptAttrs["vat-type"] || null,
      vat_number: conceptAttrs["vat-number"] || null,
      tax_id: conceptAttrs["tax-id"] || null,
    },
    ordering: {
      supported_order_types: conceptAttrs["supported-order-types"] || null,
      allowed_order_types: appSettings["allowed-order-types"] || null,
      supported_payment_types: conceptAttrs["supported-payment-types"] || null,
      pickup_payment_types: conceptAttrs["pickup-payment-types"] || null,
      deliver_payment_types: conceptAttrs["deliver-payment-types"] || null,
      default_delivery_charge_sar: conceptAttrs["default-delivery-charge"] ?? null,
      delivery_charge_per_km_sar: conceptAttrs["delivery-charge-per-km"] ?? null,
      delivery_maximum_distance_km: conceptAttrs["delivery-maximum-distance"] ?? null,
      minimum_order_amount_delivery_sar: conceptAttrs["minimum-order-amount-delivery"] ?? null,
      minimum_order_amount_pickup_sar: conceptAttrs["minimum-order-amount-pickup"] ?? null,
      minimum_order_amount_free_delivery_sar:
        conceptAttrs["minimum-order-amount-free-delivery"] ?? null,
      maximum_order_amount_cash_sar: conceptAttrs["maximum-order-amount-cash"] ?? null,
      maximum_order_amount_delivery_sar: conceptAttrs["maximum-order-amount-delivery"] ?? null,
      default_promised_time_delivery_minutes:
        conceptAttrs["default-promised-time-delta-delivery"] ?? null,
      default_promised_time_pickup_minutes:
        conceptAttrs["default-promised-time-delta-pickup"] ?? null,
      allow_advance_order: Boolean(conceptAttrs["allow-advance-order"]),
      max_days_advance_order: conceptAttrs["max-days-allowed-in-advance-order"] ?? null,
      order_cancellation_time_seconds: conceptAttrs["order-cancellation-time"] ?? null,
      cart_expiry_minutes: conceptAttrs["cart-expiry-minutes"] ?? null,
      default_opening_hours: conceptAttrs["default-opening-hours"] || null,
      default_timezone: conceptAttrs["default-timezone"] || "Asia/Riyadh",
    },
    contact: {
      call_center_number: conceptAttrs["call-center-number"] || null,
      whatsapp_number: conceptAttrs["whatsapp-number"] || null,
      feedback_email: conceptAttrs["feedback-email"] || null,
      website_link: conceptAttrs["website-link"] || null,
      twitter_link: conceptAttrs["twitter-link"] || null,
      instagram_link: conceptAttrs["instagram-link"] || null,
      facebook_link: conceptAttrs["facebook-link"] || null,
      tiktok_link: conceptAttrs["tiktok-link"] || null,
      snapchat_link: conceptAttrs["snapchat-link"] || null,
      youtube_link: conceptAttrs["youtube-link"] || null,
    },
    receipt_footer: conceptAttrs["receipt-footer"] || null,
  };

  const catalog = {
    metadata: {
      source: SITE_ORIGIN,
      platform: "Foodics Online / Solo (api.solo.skylinedynamics.com)",
      scraped_at: new Date().toISOString(),
      categories_count: categories.length,
      active_menu_items_count: activeItems.length,
      additional_catalog_items_count: additionalCatalogItems.length,
      total_unique_items_count: activeItems.length + additionalCatalogItems.length,
      items_with_modifiers_count: activeItems.filter((i) => i.modifier_groups.length > 0).length,
      items_with_allergens_count: activeItems.filter((i) => i.allergens.length > 0).length,
      modifier_groups_count: modifierGroupsList.length,
      modifiers_count: modifiersList.length,
      allergens_count: allergensList.length,
      branches_count: branches.length,
      cms_pages_count: cmsPages.length,
      coupons_count: coupons.length,
      ratings_note:
        "No public per-item star ratings or customer reviews API exists on order.shawarmahouse.com.sa; rating fields are explicitly included as null alongside items_sold & favorite from the API.",
    },
    store,
    branches,
    cms_pages: cmsPages,
    coupons,
    categories,
    items: activeItems,
    additional_catalog_items: additionalCatalogItems,
    reference_tables: {
      allergens: allergensList,
      modifier_groups: modifierGroupsList,
      modifiers: modifiersList,
    },
  };

  console.log("5/5 Writing unified RAG JSON to", OUTPUT_PATH);
  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(catalog, null, 2), "utf8");

  const stats = fs.statSync(OUTPUT_PATH);
  console.log(
    `✅ Done! Saved ${(stats.size / (1024 * 1024)).toFixed(2)} MB to ${OUTPUT_PATH}`,
  );
  console.log("Summary:", JSON.stringify(catalog.metadata, null, 2));
}

main().catch((err) => {
  console.error("❌ Catalog fetch failed:", err);
  process.exit(1);
});
