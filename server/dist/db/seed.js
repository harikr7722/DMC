import { getDb } from './database.js';
import { hashPassword } from '../services/authService.js';
export function seedDatabase(force = false) {
    const db = getDb();
    const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM destinations').get();
    if (countRow.cnt > 0 && !force) {
        return;
    }
    const now = new Date().toISOString();
    if (force) {
        db.exec(`
      DELETE FROM notifications;
      DELETE FROM support_tickets;
      DELETE FROM cancellation_requests;
      DELETE FROM payments;
      DELETE FROM booking_items;
      DELETE FROM bookings;
      DELETE FROM cart_items;
      DELETE FROM carts;
      DELETE FROM recently_viewed;
      DELETE FROM search_cache;
      DELETE FROM special_offers;
      DELETE FROM promo_codes;
      DELETE FROM markup_rules;
      DELETE FROM product_mappings;
      DELETE FROM activity_tickets;
      DELETE FROM activities;
      DELETE FROM transfers;
      DELETE FROM room_rates;
      DELETE FROM hotel_rooms;
      DELETE FROM hotels;
      DELETE FROM suppliers;
      DELETE FROM destinations;
      DELETE FROM password_resets;
      DELETE FROM users;
    `);
    }
    // 1. Users (Demo Consumer + Admin)
    const insertUser = db.prepare(`
    INSERT INTO users (id, email, password_hash, first_name, last_name, phone, nationality, preferred_currency, role, loyalty_points, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
    insertUser.run('usr_demo_guest', 'guest@solaradmc.com', hashPassword('Guest@123'), 'Aria', 'Patel', '+971 50 482 1920', 'United Arab Emirates', 'USD', 'customer', 2450, now, now);
    insertUser.run('usr_demo_admin', 'admin@solaradmc.com', hashPassword('Admin@123'), 'Marcus', 'Vance', '+971 4 550 8901', 'United Kingdom', 'USD', 'admin', 0, now, now);
    // 2. Destinations
    const destinations = [
        {
            id: 'dst_dubai',
            slug: 'dubai',
            name: 'Dubai',
            country: 'United Arab Emirates',
            region: 'Middle East',
            iata: 'DXB',
            tagline: 'Desert horizons, architectural icons & beachfront luxury',
            desc: 'A dazzling nexus of futuristic skyscrapers, golden Arabian dunes, championship hospitality, and world-class family attractions.',
            hero: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1600&q=80',
            thumb: 'https://images.unsplash.com/photo-1518684079-3c830dcef090?auto=format&fit=crop&w=900&q=80',
            season: 'Nov – Apr',
            currency: 'AED',
            tz: 'Asia/Dubai',
            tax: 0.05,
            featured: 1,
            pop: 98,
            highlights: ['Burj Khalifa & Downtown', 'Arabian Desert Safaris', 'Palm Jumeirah Resorts', 'Dubai Marina Yachts'],
        },
        {
            id: 'dst_maldives',
            slug: 'maldives',
            name: 'Maldives',
            country: 'Maldives',
            region: 'Indian Ocean',
            iata: 'MLE',
            tagline: 'Overwater sanctuaries framed by turquoise lagoons',
            desc: 'An archipelago of coral atolls offering barefoot island luxury, private seaplane transfers, coral reef diving, and serene sunset horizons.',
            hero: 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1600&q=80',
            thumb: 'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?auto=format&fit=crop&w=900&q=80',
            season: 'Dec – Apr',
            currency: 'USD',
            tz: 'Indian/Maldives',
            tax: 0.10,
            featured: 1,
            pop: 95,
            highlights: ['Overwater Pool Villas', 'Seaplane Island Transfers', 'Manta & Reef Snorkeling', 'Private Sandbank Dining'],
        },
        {
            id: 'dst_singapore',
            slug: 'singapore',
            name: 'Singapore',
            country: 'Singapore',
            region: 'Southeast Asia',
            iata: 'SIN',
            tagline: 'Garden megacity of culinary craft & family wonder',
            desc: 'Lush botanical domes, iconic waterfront skylines, seamless airport transit, and thrilling island adventures on Sentosa.',
            hero: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1600&q=80',
            thumb: 'https://images.unsplash.com/photo-1565967511849-76a60a516170?auto=format&fit=crop&w=900&q=80',
            season: 'Year-round',
            currency: 'SGD',
            tz: 'Asia/Singapore',
            tax: 0.09,
            featured: 1,
            pop: 92,
            highlights: ['Marina Bay Waterfront', 'Gardens by the Bay', 'Universal Studios Sentosa', 'Michelin Hawker Tours'],
        },
        {
            id: 'dst_bali',
            slug: 'bali',
            name: 'Bali',
            country: 'Indonesia',
            region: 'Southeast Asia',
            iata: 'DPS',
            tagline: 'Emerald rice terraces, cliffside temples & ocean calm',
            desc: 'Soulful retreats in Ubud, sunlit beaches in Uluwatu and Seminyak, private driver excursions, and warm Balinese hospitality.',
            hero: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1600&q=80',
            thumb: 'https://images.unsplash.com/photo-1555400038-63f5ba517a47?auto=format&fit=crop&w=900&q=80',
            season: 'May – Oct',
            currency: 'USD',
            tz: 'Asia/Makassar',
            tax: 0.11,
            featured: 1,
            pop: 90,
            highlights: ['Ubud Rice Terraces', 'Uluwatu Cliff Temples', 'Nusa Penida Day Trips', 'Private Spa Villas'],
        },
        {
            id: 'dst_paris',
            slug: 'paris',
            name: 'Paris',
            country: 'France',
            region: 'Europe',
            iata: 'CDG',
            tagline: 'Timeless boulevards, grand museums & Seine twilight',
            desc: 'Historic grandeur meets contemporary gastronomy, skip-the-line museum access, and effortless private transfers across the City of Light.',
            hero: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1600&q=80',
            thumb: 'https://images.unsplash.com/photo-1499856871958-5b9627545d1a?auto=format&fit=crop&w=900&q=80',
            season: 'Apr – Oct',
            currency: 'EUR',
            tz: 'Europe/Paris',
            tax: 0.10,
            featured: 1,
            pop: 94,
            highlights: ['Eiffel Tower Summit', 'Louvre Private Tours', 'Seine Dinner Cruises', 'Disneyland Paris Transfers'],
        },
        {
            id: 'dst_tokyo',
            slug: 'tokyo',
            name: 'Tokyo',
            country: 'Japan',
            region: 'East Asia',
            iata: 'HND',
            tagline: 'Neon precision, sacred shrines & alpine Mt. Fuji escapes',
            desc: 'Seamless blend of ancient craftsmanship and kinetic modern energy with curated private guides and high-speed excursions.',
            hero: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1600&q=80',
            thumb: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=900&q=80',
            season: 'Mar – May & Oct – Nov',
            currency: 'JPY',
            tz: 'Asia/Tokyo',
            tax: 0.10,
            featured: 1,
            pop: 91,
            highlights: ['Shibuya & Ginza Stays', 'Mt. Fuji Day Tours', 'TeamLab & Culture', 'Private Airport Meet & Greet'],
        },
    ];
    const insertDest = db.prepare(`
    INSERT INTO destinations (id, slug, name, country, region, iata_code, description, hero_image, thumbnail, tagline, best_season, currency_code, timezone, tax_rate, is_featured, popularity_score, highlights_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
    for (const d of destinations) {
        insertDest.run(d.id, d.slug, d.name, d.country, d.region, d.iata, d.desc, d.hero, d.thumb, d.tagline, d.season, d.currency, d.tz, d.tax, d.featured, d.pop, JSON.stringify(d.highlights));
    }
    // 3. Suppliers
    const insertSupplier = db.prepare(`
    INSERT INTO suppliers (id, code, name, type, categories_json, adapter_key, api_endpoint, status, priority, default_currency, avg_latency_ms, commission_rate, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, 'USD', ?, ?, ?, ?)
  `);
    insertSupplier.run('sup_direct', 'SOLARA_DIR', 'Solara Direct Contracting', 'direct', JSON.stringify(['hotel', 'transfer', 'activity']), 'direct_sql', 'internal://direct-contracts', 1, 25, 0, 'Directly contracted hotel allotments, owned fleet, and exclusive DMC excursions.', now);
    insertSupplier.run('sup_bedbank', 'BEDBANK_A', 'BedBank Alpha API', 'third_party', JSON.stringify(['hotel']), 'bedbank_alpha', 'https://sandbox.bedbank-alpha.example/v3', 2, 180, 3.5, 'Global hotel wholesaler feed with dynamic net rates.', now);
    insertSupplier.run('sup_globbeds', 'GLOBBEDS_B', 'GlobalBeds Beta Feed', 'third_party', JSON.stringify(['hotel']), 'globalbeds_beta', 'https://api.globalbeds-beta.example/xml', 3, 240, 4.0, 'Secondary bedbank feed for rate parity comparison and deduplication.', now);
    insertSupplier.run('sup_rideconn', 'RIDECONN', 'RideConnect Transfers API', 'third_party', JSON.stringify(['transfer']), 'rideconnect', 'https://api.rideconnect.example/v2', 2, 140, 5.0, 'Worldwide airport, intercity, and chauffeur transfer aggregator.', now);
    insertSupplier.run('sup_exphub', 'EXPHUB', 'ExperienceHub Attractions API', 'third_party', JSON.stringify(['activity']), 'experiencehub', 'https://api.experiencehub.example/v1', 2, 165, 6.0, 'Instant-ticketing supplier for theme parks, tours, and attractions.', now);
    // 4. Hotels + Rooms + Multi-Supplier Rates
    const hotelsData = [
        {
            id: 'htl_dxb_palm',
            destId: 'dst_dubai',
            slug: 'aurelia-palm-resort-dubai',
            name: 'Aurelia Palm Grand Resort & Spa',
            stars: 5,
            rating: 4.9,
            reviews: 1248,
            address: 'West Crescent, Palm Jumeirah, Dubai',
            district: 'Palm Jumeirah',
            shortDesc: 'Private-beach flagship resort with infinity lagoons, sky dining, and direct views of the Dubai Marina skyline.',
            desc: 'Set along 500 meters of golden sand on the West Crescent of Palm Jumeirah, Aurelia Palm Grand Resort & Spa combines contemporary Arabian design with expansive family suites, an award-winning thalasso spa, six signature restaurants, and complimentary kids club access.',
            type: 'Resort',
            badge: 'Best Seller',
            popular: 1,
            images: [
                'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
                'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
                'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80',
            ],
            facilities: ['Private Beach', 'Infinity Pool', 'Spa & Wellness', 'Kids Club', 'Free Wi-Fi', 'Airport Shuttle', 'Fine Dining', 'Fitness Center'],
            highlights: ['Complimentary Aqua Park Pass', 'Late checkout subject to availability', '24/7 Butler Service on Suites'],
            rooms: [
                {
                    id: 'rm_dxb_palm_dlx',
                    name: 'Deluxe Sea View King',
                    code: 'DLX-SV',
                    desc: 'Sunlit 52 sqm sanctuary with private balcony overlooking the Arabian Gulf.',
                    bed: '1 King Bed',
                    sqm: 52,
                    maxA: 2,
                    maxC: 2,
                    maxO: 3,
                    view: 'Sea View',
                    amenities: ['Balcony', 'Rain Shower', 'Soaking Tub', 'Nespresso Bar', 'Smart TV', 'Free Wi-Fi'],
                    img: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80',
                    rates: [
                        { id: 'rt_dp_1', sup: 'sup_direct', sH: 'DIR-PALM-01', sR: 'DLX-SV-BB', plan: 'Direct Flexible Rate', board: 'Bed & Breakfast', ref: 1, days: 3, pol: 'Free cancellation up to 3 days prior to check-in.', net: 295, avail: 9, meal: 'Daily international buffet breakfast included', tag: 'Direct Contract', direct: 1 },
                        { id: 'rt_dp_2', sup: 'sup_bedbank', sH: 'BBA-DXB-881', sR: 'DLX-KING-BB', plan: 'BedBank Saver BB', board: 'BB', ref: 1, days: 5, pol: 'Free cancellation up to 5 days prior to check-in.', net: 312, avail: 6, meal: 'Buffet breakfast at Saffron Terrace', tag: null, direct: 0 },
                        { id: 'rt_dp_3', sup: 'sup_globbeds', sH: 'GLB-9021', sR: 'DLX-SV-NR', plan: 'Early Bird Non-Refundable', board: 'Room Only', ref: 0, days: 0, pol: 'Non-refundable. 100% penalty applies upon cancellation.', net: 238, avail: 5, meal: 'Room only — breakfast available on site', tag: 'Best Value', direct: 0 },
                        { id: 'rt_dp_4', sup: 'sup_direct', sH: 'DIR-PALM-01', sR: 'DLX-SV-HB', plan: 'Half Board Indulgence', board: 'Half Board', ref: 1, days: 3, pol: 'Free cancellation up to 3 days prior to check-in.', net: 375, avail: 7, meal: 'Daily breakfast plus 3-course dinner at 4 restaurants', tag: 'Popular', direct: 1 },
                    ],
                },
                {
                    id: 'rm_dxb_palm_fam',
                    name: 'Lagoon Family Suite',
                    code: 'FAM-LG',
                    desc: 'Spacious 86 sqm suite featuring separate living lounge, twin sofa beds, and terrace.',
                    bed: '1 King Bed + Sofa Bed',
                    sqm: 86,
                    maxA: 3,
                    maxC: 2,
                    maxO: 4,
                    view: 'Lagoon & Pool View',
                    amenities: ['Separate Lounge', 'Pool Terrace', '2 Bathrooms', 'Kids Welcome Kit', 'Minibar', 'Free Wi-Fi'],
                    img: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=900&q=80',
                    rates: [
                        { id: 'rt_dp_5', sup: 'sup_direct', sH: 'DIR-PALM-01', sR: 'FAM-LG-BB', plan: 'Family Escape BB', board: 'Bed & Breakfast', ref: 1, days: 2, pol: 'Free cancellation up to 2 days prior to check-in.', net: 445, avail: 5, meal: 'Breakfast for the whole family included', tag: 'Kids Stay Free', direct: 1 },
                        { id: 'rt_dp_6', sup: 'sup_direct', sH: 'DIR-PALM-01', sR: 'FAM-LG-AI', plan: 'All-Inclusive Family', board: 'All Inclusive', ref: 1, days: 5, pol: 'Free cancellation up to 5 days prior to check-in.', net: 585, avail: 4, meal: 'All meals, selected beverages & poolside snacks', tag: 'All Inclusive', direct: 1 },
                    ],
                },
            ],
        },
        {
            id: 'htl_dxb_downtown',
            destId: 'dst_dubai',
            slug: 'solstice-boulevard-downtown-dubai',
            name: 'Solstice Boulevard Hotel Downtown',
            stars: 5,
            rating: 4.8,
            reviews: 892,
            address: 'Sheikh Mohammed bin Rashid Blvd, Downtown Dubai',
            district: 'Downtown Dubai',
            shortDesc: 'Steps from Burj Khalifa and Dubai Mall with rooftop infinity pool and refined urban suites.',
            desc: 'An architectural gem positioned in the beating heart of Downtown Dubai. Enjoy direct walkway access to luxury shopping, illuminated fountain views from the 28th-floor sky deck, and effortless business-to-leisure connectivity.',
            type: 'City Hotel',
            badge: 'Downtown Icon',
            popular: 1,
            images: [
                'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=80',
                'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80',
            ],
            facilities: ['Rooftop Pool', 'Spa & Wellness', 'Free Wi-Fi', 'Fitness Center', 'Business Lounge', 'Fine Dining', 'Valet Parking'],
            highlights: ['5-min walk to Dubai Mall', 'Direct skyline views', 'Complimentary espresso lounge'],
            rooms: [
                {
                    id: 'rm_dxb_dt_prem',
                    name: 'Premier Skyline Room',
                    code: 'PRM-SKY',
                    desc: 'Floor-to-ceiling windows framing the Downtown skyline in 46 sqm of refined calm.',
                    bed: '1 King Bed',
                    sqm: 46,
                    maxA: 2,
                    maxC: 1,
                    maxO: 3,
                    view: 'City Skyline View',
                    amenities: ['Floor-to-ceiling Glass', 'Work Desk', 'Walk-in Shower', 'Smart Controls', 'Free Wi-Fi'],
                    img: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=900&q=80',
                    rates: [
                        { id: 'rt_dt_1', sup: 'sup_bedbank', sH: 'BBA-DXB-442', sR: 'PRM-RO', plan: 'Flexible Room Only', board: 'Room Only', ref: 1, days: 2, pol: 'Free cancellation up to 2 days prior to check-in.', net: 215, avail: 11, meal: 'Room only', tag: null, direct: 0 },
                        { id: 'rt_dt_2', sup: 'sup_direct', sH: 'DIR-DT-02', sR: 'PRM-BB', plan: 'Direct Skyline BB', board: 'Bed & Breakfast', ref: 1, days: 3, pol: 'Free cancellation up to 3 days prior to check-in.', net: 248, avail: 8, meal: 'Daily breakfast at Brasserie 28', tag: 'Direct Contract', direct: 1 },
                        { id: 'rt_dt_3', sup: 'sup_globbeds', sH: 'GLB-5532', sR: 'PRM-NR', plan: 'Advance Purchase NR', board: 'Room Only', ref: 0, days: 0, pol: 'Non-refundable special rate.', net: 189, avail: 6, meal: 'Room only', tag: 'Save 15%', direct: 0 },
                    ],
                },
            ],
        },
        {
            id: 'htl_dxb_marina',
            destId: 'dst_dubai',
            slug: 'harborview-suites-marina-dubai',
            name: 'Harborview Suites Dubai Marina',
            stars: 4,
            rating: 4.6,
            reviews: 640,
            address: 'Al Marsa Street, Dubai Marina',
            district: 'Dubai Marina',
            shortDesc: 'Contemporary waterfront hotel ideal for families and longer stays near JBR Beach.',
            desc: 'Bright apartment-style suites directly on the Marina promenade, combining kitchenettes, a sunlit lap pool, and easy tram access to JBR Beach and Bluewaters Island.',
            type: 'Hotel Apartment',
            badge: 'Great Value',
            popular: 0,
            images: [
                'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80',
                'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1200&q=80',
            ],
            facilities: ['Pool', 'Free Wi-Fi', 'Kitchenette', 'Fitness Center', 'Family Rooms', 'Airport Shuttle'],
            highlights: ['Walk to JBR Beach', 'Direct Marina promenade', 'Spacious family floorplans'],
            rooms: [
                {
                    id: 'rm_dxb_mr_stu',
                    name: 'Marina View Junior Suite',
                    code: 'JNR-MAR',
                    desc: 'Modern 48 sqm suite with kitchenette and private marina balcony.',
                    bed: '1 Queen Bed + Daybed',
                    sqm: 48,
                    maxA: 2,
                    maxC: 2,
                    maxO: 4,
                    view: 'Marina View',
                    amenities: ['Kitchenette', 'Balcony', 'Washer/Dryer', 'Smart TV', 'Free Wi-Fi'],
                    img: 'https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=900&q=80',
                    rates: [
                        { id: 'rt_mr_1', sup: 'sup_direct', sH: 'DIR-MAR-03', sR: 'JNR-BB', plan: 'Direct Marina BB', board: 'Bed & Breakfast', ref: 1, days: 2, pol: 'Free cancellation up to 48 hours prior to arrival.', net: 152, avail: 12, meal: 'Continental & hot breakfast included', tag: 'Direct Contract', direct: 1 },
                        { id: 'rt_mr_2', sup: 'sup_bedbank', sH: 'BBA-DXB-219', sR: 'JNR-RO', plan: 'Room Only Flexible', board: 'Room Only', ref: 1, days: 1, pol: 'Free cancellation up to 24 hours prior to arrival.', net: 129, avail: 8, meal: 'Room only', tag: null, direct: 0 },
                    ],
                },
            ],
        },
        {
            id: 'htl_mle_lagoon',
            destId: 'dst_maldives',
            slug: 'velara-atoll-lagoon-villas',
            name: 'Velara Atoll Overwater Sanctuary',
            stars: 5,
            rating: 4.95,
            reviews: 512,
            address: 'Noonu Atoll, Republic of Maldives',
            district: 'Noonu Atoll',
            shortDesc: 'Secluded overwater pool villas surrounded by house-reef coral gardens and powdery white sand.',
            desc: 'A 40-minute scenic seaplane journey north of Malé unlocks Velara Atoll — an intimate sanctuary of thatched overwater villas with glass floor panels, plunge pools, organic reef-to-table cuisine, and an onboard marine biologist.',
            type: 'Island Resort',
            badge: 'Luxury Escape',
            popular: 1,
            images: [
                'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=80',
                'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?auto=format&fit=crop&w=1200&q=80',
            ],
            facilities: ['Private Pool', 'Overwater Spa', 'House Reef', 'All-Inclusive Dining', 'Diving Center', 'Free Wi-Fi', 'Seaplane Lounge'],
            highlights: ['Direct reef ladder access', 'Complimentary sunset dolphin cruise', 'Floating breakfast upgrade available'],
            rooms: [
                {
                    id: 'rm_mle_owv',
                    name: 'Sunset Overwater Pool Villa',
                    code: 'OWV-PL',
                    desc: '125 sqm overwater villa with private infinity plunge pool and direct lagoon deck.',
                    bed: '1 King Four-Poster Bed',
                    sqm: 125,
                    maxA: 2,
                    maxC: 1,
                    maxO: 3,
                    view: 'Sunset Lagoon View',
                    amenities: ['Private Infinity Pool', 'Lagoon Ladder', 'Outdoor Tub', 'Wine Cooler', 'Free Wi-Fi'],
                    img: 'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=900&q=80',
                    rates: [
                        { id: 'rt_ml_1', sup: 'sup_direct', sH: 'DIR-MLE-01', sR: 'OWV-HB', plan: 'Direct Half Board', board: 'Half Board', ref: 1, days: 7, pol: 'Free cancellation up to 7 days prior to arrival.', net: 790, avail: 4, meal: 'Daily breakfast & gourmet 3-course dinner', tag: 'Direct Contract', direct: 1 },
                        { id: 'rt_ml_2', sup: 'sup_direct', sH: 'DIR-MLE-01', sR: 'OWV-AI', plan: 'Island All Inclusive', board: 'All Inclusive', ref: 1, days: 7, pol: 'Free cancellation up to 7 days prior to arrival.', net: 960, avail: 3, meal: 'All dining, premium drinks & snorkeling gear', tag: 'All Inclusive', direct: 1 },
                        { id: 'rt_ml_3', sup: 'sup_bedbank', sH: 'BBA-MLE-101', sR: 'OWV-BB', plan: 'BedBank Villa BB', board: 'BB', ref: 0, days: 0, pol: 'Non-refundable seasonal promotion.', net: 710, avail: 2, meal: 'Daily champagne breakfast', tag: 'Limited Deal', direct: 0 },
                    ],
                },
            ],
        },
        {
            id: 'htl_sin_bay',
            destId: 'dst_singapore',
            slug: 'meridian-bay-singapore',
            name: 'Meridian Bay Residences Singapore',
            stars: 5,
            rating: 4.85,
            reviews: 1034,
            address: '10 Marina Boulevard, Marina Bay, Singapore',
            district: 'Marina Bay',
            shortDesc: 'Botanical luxury high above Marina Bay with sky garden pool and Michelin-starred dining.',
            desc: 'Awarded for biophilic architecture, Meridian Bay places you minutes from Gardens by the Bay, Esplanade, and premier shopping along Orchard Road.',
            type: 'City Hotel',
            badge: 'Top Rated',
            popular: 1,
            images: [
                'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
                'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1200&q=80',
            ],
            facilities: ['Sky Pool', 'Spa & Wellness', 'Free Wi-Fi', 'Fine Dining', 'Club Lounge', 'Fitness Center'],
            highlights: ['Panoramic bay views', 'Steps from MRT interchange', 'Complimentary evening refreshments in Club'],
            rooms: [
                {
                    id: 'rm_sin_bay_dlx',
                    name: 'Bayfront Deluxe King',
                    code: 'BAY-DLX',
                    desc: '44 sqm contemporary room overlooking Marina Bay and Gardens.',
                    bed: '1 King Bed',
                    sqm: 44,
                    maxA: 2,
                    maxC: 1,
                    maxO: 3,
                    view: 'Bay View',
                    amenities: ['Bathtub', 'Espresso Machine', 'Smart TV', 'Blackout Curtains', 'Free Wi-Fi'],
                    img: 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=900&q=80',
                    rates: [
                        { id: 'rt_sn_1', sup: 'sup_direct', sH: 'DIR-SIN-01', sR: 'BAY-BB', plan: 'Direct Flexible BB', board: 'Bed & Breakfast', ref: 1, days: 3, pol: 'Free cancellation up to 3 days prior to arrival.', net: 268, avail: 8, meal: 'International & Asian breakfast buffet', tag: 'Direct Contract', direct: 1 },
                        { id: 'rt_sn_2', sup: 'sup_globbeds', sH: 'GLB-SIN-42', sR: 'BAY-RO', plan: 'GlobalBeds Saver RO', board: 'RO', ref: 1, days: 2, pol: 'Free cancellation up to 48 hours prior to arrival.', net: 235, avail: 5, meal: 'Room only', tag: null, direct: 0 },
                    ],
                },
            ],
        },
        {
            id: 'htl_dps_ubud',
            destId: 'dst_bali',
            slug: 'surya-valley-sanctuary-ubud',
            name: 'Surya Valley Sanctuary Ubud',
            stars: 5,
            rating: 4.9,
            reviews: 730,
            address: 'Jalan Raya Sayan, Ubud, Bali',
            district: 'Ubud',
            shortDesc: 'Jungle-canopy private pool villas overlooking the sacred Ayung River valley.',
            desc: 'Designed with reclaimed teak and volcanic stone, Surya Valley immerses guests in tranquil tropical foliage with complimentary morning yoga, organic garden dining, and curated temple excursions.',
            type: 'Boutique Resort',
            badge: 'Honeymoon Pick',
            popular: 1,
            images: [
                'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80',
                'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80',
            ],
            facilities: ['Private Pool', 'Yoga Pavilion', 'Spa & Wellness', 'Organic Restaurant', 'Free Wi-Fi', 'Airport Shuttle'],
            highlights: ['Complimentary daily yoga', 'Afternoon tea overlooking valley', 'Private butler WhatsApp concierge'],
            rooms: [
                {
                    id: 'rm_dps_villa',
                    name: 'Canopy Valley Pool Villa',
                    code: 'CVP-VIL',
                    desc: '95 sqm private sanctuary featuring plunge pool, outdoor gazebo, and valley deck.',
                    bed: '1 King Canopy Bed',
                    sqm: 95,
                    maxA: 2,
                    maxC: 1,
                    maxO: 3,
                    view: 'Jungle Valley View',
                    amenities: ['Private Pool', 'Outdoor Gazebo', 'Deep Soaking Tub', 'Daily Afternoon Tea', 'Free Wi-Fi'],
                    img: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80',
                    rates: [
                        { id: 'rt_dp_bal_1', sup: 'sup_direct', sH: 'DIR-DPS-01', sR: 'CVP-BB', plan: 'Direct Retreat BB', board: 'Bed & Breakfast', ref: 1, days: 3, pol: 'Free cancellation up to 3 days prior to arrival.', net: 210, avail: 6, meal: 'Floating or à la carte breakfast included', tag: 'Direct Contract', direct: 1 },
                        { id: 'rt_dp_bal_2', sup: 'sup_bedbank', sH: 'BBA-DPS-310', sR: 'CVP-HB', plan: 'Half Board Sanctuary', board: 'Half Board', ref: 1, days: 5, pol: 'Free cancellation up to 5 days prior to arrival.', net: 265, avail: 4, meal: 'Daily breakfast and Balinese tasting dinner', tag: null, direct: 0 },
                    ],
                },
            ],
        },
        {
            id: 'htl_par_opera',
            destId: 'dst_paris',
            slug: 'maison-lumiere-opera-paris',
            name: 'Maison Lumière Opéra Paris',
            stars: 5,
            rating: 4.82,
            reviews: 950,
            address: '14 Rue de la Paix, 2nd Arrondissement, Paris',
            district: 'Opéra / Place Vendôme',
            shortDesc: 'Haussmann elegance steps from the Louvre, Palais Garnier, and Place Vendôme.',
            desc: 'Restored 19th-century townhouse offering marble fireplaces, velvet-lined suites, a vaulted stone wellness hammam, and French patisserie mornings.',
            type: 'Boutique Hotel',
            badge: 'Historic Gem',
            popular: 1,
            images: [
                'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=80',
                'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80',
            ],
            facilities: ['Spa & Hammam', 'Free Wi-Fi', 'Fine Dining', 'Concierge', 'Airport Shuttle', 'Pet Friendly'],
            highlights: ['10-min walk to The Louvre', 'Artisanal Parisian breakfast', 'Multilingual Les Clefs d’Or desk'],
            rooms: [
                {
                    id: 'rm_par_sup',
                    name: 'Prestige Boulevard Suite',
                    code: 'PRB-STE',
                    desc: '42 sqm Parisian suite with Juliet balcony and bespoke marble bath.',
                    bed: '1 King Bed',
                    sqm: 42,
                    maxA: 2,
                    maxC: 1,
                    maxO: 3,
                    view: 'Boulevard View',
                    amenities: ['Juliet Balcony', 'Marble Bath', 'Luxury Toiletries', 'Nespresso', 'Free Wi-Fi'],
                    img: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=900&q=80',
                    rates: [
                        { id: 'rt_par_1', sup: 'sup_direct', sH: 'DIR-PAR-01', sR: 'PRB-BB', plan: 'Direct Parisian BB', board: 'Bed & Breakfast', ref: 1, days: 4, pol: 'Free cancellation up to 4 days prior to check-in.', net: 340, avail: 6, meal: 'Continental & hot French breakfast', tag: 'Direct Contract', direct: 1 },
                        { id: 'rt_par_2', sup: 'sup_globbeds', sH: 'GLB-PAR-99', sR: 'PRB-NR', plan: 'Non-Refundable Offer', board: 'Room Only', ref: 0, days: 0, pol: 'Non-refundable upon booking.', net: 285, avail: 4, meal: 'Room only', tag: 'Save 16%', direct: 0 },
                    ],
                },
            ],
        },
        {
            id: 'htl_tyo_ginza',
            destId: 'dst_tokyo',
            slug: 'kanso-tower-ginza-tokyo',
            name: 'Kanso Tower Hotel Ginza',
            stars: 4,
            rating: 4.86,
            reviews: 810,
            address: '6-12-10 Ginza, Chuo-ku, Tokyo',
            district: 'Ginza',
            shortDesc: 'Minimalist Japanese sanctuary with rooftop cedar onsen and express airport access.',
            desc: 'Calm architectural retreat in the center of Ginza blending cedar wood craftsmanship, Japanese soaking baths, and a top-floor bar overlooking Tokyo Tower.',
            type: 'City Hotel',
            badge: 'Traveler Favorite',
            popular: 1,
            images: [
                'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1200&q=80',
                'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=80',
            ],
            facilities: ['Onsen Bath', 'Free Wi-Fi', 'Fine Dining', 'Fitness Center', '24h Reception', 'Luggage Storage'],
            highlights: ['3-min walk to Ginza Station', 'Complimentary rooftop onsen', 'Direct Haneda Limousine stop'],
            rooms: [
                {
                    id: 'rm_tyo_std',
                    name: 'Ginza Skyline Corner Twin',
                    code: 'GNZ-TWN',
                    desc: '34 sqm minimalist Japanese-modern corner room with deep soaking tub.',
                    bed: '2 Semi-Double Beds',
                    sqm: 34,
                    maxA: 2,
                    maxC: 2,
                    maxO: 3,
                    view: 'Tokyo Tower View',
                    amenities: ['Soaking Tub', 'Yukata Robes', 'Air Purifier', 'Smart TV', 'Free Wi-Fi'],
                    img: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=900&q=80',
                    rates: [
                        { id: 'rt_ty_1', sup: 'sup_direct', sH: 'DIR-TYO-01', sR: 'GNZ-BB', plan: 'Direct Tokyo BB', board: 'Bed & Breakfast', ref: 1, days: 3, pol: 'Free cancellation up to 3 days prior to arrival.', net: 195, avail: 10, meal: 'Japanese & Western buffet breakfast', tag: 'Direct Contract', direct: 1 },
                        { id: 'rt_ty_2', sup: 'sup_bedbank', sH: 'BBA-TYO-77', sR: 'GNZ-RO', plan: 'Room Only Flexible', board: 'RO', ref: 1, days: 2, pol: 'Free cancellation up to 48 hours prior to arrival.', net: 168, avail: 7, meal: 'Room only', tag: null, direct: 0 },
                    ],
                },
            ],
        },
    ];
    const insertHotel = db.prepare(`
    INSERT INTO hotels (id, destination_id, slug, name, star_rating, guest_rating, review_count, address, district, short_description, description, property_type, images_json, facilities_json, highlights_json, is_popular, badge, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
  `);
    const insertRoom = db.prepare(`
    INSERT INTO hotel_rooms (id, hotel_id, name, code, description, bed_type, size_sqm, max_adults, max_children, max_occupancy, amenities_json, images_json, view_type)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
    const insertRate = db.prepare(`
    INSERT INTO room_rates (id, hotel_id, room_id, supplier_id, supplier_hotel_ref, supplier_room_ref, rate_plan_name, board_basis, is_refundable, cancellation_days, cancellation_policy, net_price_usd, rooms_available, meal_plan_detail, promo_tag, is_direct_contract, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
    const insertMapping = db.prepare(`
    INSERT INTO product_mappings (id, category, supplier_id, supplier_product_id, supplier_product_name, internal_product_id, internal_product_name, destination_id, mapping_metadata_json, confidence_score, status, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'mapped', ?)
  `);
    let mapIdx = 1;
    for (const h of hotelsData) {
        insertHotel.run(h.id, h.destId, h.slug, h.name, h.stars, h.rating, h.reviews, h.address, h.district, h.shortDesc, h.desc, h.type, JSON.stringify(h.images), JSON.stringify(h.facilities), JSON.stringify(h.highlights), h.popular, h.badge);
        const seenSupplierHotel = new Set();
        for (const r of h.rooms) {
            insertRoom.run(r.id, h.id, r.name, r.code, r.desc, r.bed, r.sqm, r.maxA, r.maxC, r.maxO, JSON.stringify(r.amenities), JSON.stringify([r.img]), r.view);
            for (const rt of r.rates) {
                insertRate.run(rt.id, h.id, r.id, rt.sup, rt.sH, rt.sR, rt.plan, rt.board, rt.ref, rt.days, rt.pol, rt.net, rt.avail, rt.meal, rt.tag, rt.direct, now);
                const mk = `${rt.sup}:${rt.sH}`;
                if (!seenSupplierHotel.has(mk)) {
                    seenSupplierHotel.add(mk);
                    insertMapping.run(`map_${String(mapIdx++).padStart(3, '0')}`, 'hotel', rt.sup, rt.sH, `${h.name} (${rt.sH})`, h.id, h.name, h.destId, JSON.stringify({ starRating: h.stars, boardNormalized: rt.board, roomMapped: r.code }), rt.direct ? 1.0 : 0.96, now);
                }
            }
        }
    }
    // 5. Transfers
    const transfersData = [
        { id: 'trf_dxb_sedan', dest: 'dst_dubai', sup: 'sup_direct', ref: 'DXB-EXEC-SED', name: 'Dubai Airport Executive Sedan', type: 'airport', mode: 'private', cat: 'Executive Sedan', model: 'Mercedes-Benz E-Class or similar', pickup: 'Dubai International Airport (DXB)', dropoff: 'Downtown / Palm Jumeirah Hotel', dur: 35, km: 28, pax: 3, lug: 3, net: 58, disc: 10, img: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=900&q=80', feats: ['Meet & Greet with Nameboard', '60-min Free Flight Wait', 'Bottled Water', 'Wi-Fi Onboard'], direct: 1 },
        { id: 'trf_dxb_suv', dest: 'dst_dubai', sup: 'sup_direct', ref: 'DXB-LUX-SUV', name: 'Dubai Airport Luxury SUV', type: 'airport', mode: 'private', cat: 'Luxury SUV', model: 'Cadillac Escalade / GMC Yukon', pickup: 'Dubai International Airport (DXB)', dropoff: 'Any Dubai City Hotel', dur: 35, km: 28, pax: 6, lug: 6, net: 95, disc: 10, img: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=900&q=80', feats: ['Meet & Greet at Arrivals', 'Child Seat Available', 'Flight Tracking', 'Luggage Assistance'], direct: 1 },
        { id: 'trf_dxb_shared', dest: 'dst_dubai', sup: 'sup_rideconn', ref: 'RC-DXB-SHR', name: 'Dubai Shared Airport Shuttle', type: 'airport', mode: 'shared', cat: 'Shared Minibus', model: 'Toyota Hiace Coach', pickup: 'Dubai International Airport (DXB)', dropoff: 'Central Dubai Hotels', dur: 65, km: 32, pax: 12, lug: 12, net: 16, disc: 8, img: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=900&q=80', feats: ['Air-Conditioned Coach', 'Guaranteed Seat', 'Budget Friendly', '24/7 Dispatch'], direct: 0 },
        { id: 'trf_dxb_auh', dest: 'dst_dubai', sup: 'sup_rideconn', ref: 'RC-DXB-AUH', name: 'Dubai to Abu Dhabi Intercity Chauffeur', type: 'intercity', mode: 'private', cat: 'Intercity Van', model: 'Mercedes-Benz V-Class', pickup: 'Dubai Hotel', dropoff: 'Abu Dhabi Hotel / Corniche', dur: 90, km: 140, pax: 6, lug: 6, net: 138, disc: 12, img: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=900&q=80', feats: ['Door-to-Door Transfer', 'Professional Chauffeur', 'Toll Charges Included', 'Flexible Departure'], direct: 0 },
        { id: 'trf_mle_boat', dest: 'dst_maldives', sup: 'sup_direct', ref: 'MLE-SPD-01', name: 'Malé Airport Shared Speedboat', type: 'airport', mode: 'shared', cat: 'Speedboat', model: 'Luxury Twin-Engine Speedboat', pickup: 'Velana Int’l Airport Jetty (MLE)', dropoff: 'Atoll Resort Jetty', dur: 45, km: 34, pax: 16, lug: 20, net: 115, disc: 5, img: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=900&q=80', feats: ['Island Meet & Assist', 'Life Jackets & Refreshments', 'Flight Sync Dispatch'], direct: 1 },
        { id: 'trf_mle_yacht', dest: 'dst_maldives', sup: 'sup_direct', ref: 'MLE-PVT-02', name: 'Private Seaplane / Yacht Charter', type: 'airport', mode: 'private', cat: 'Luxury Charter', model: 'Private Resort Transfer', pickup: 'Velana Airport VIP Terminal (MLE)', dropoff: 'Velara Atoll Sanctuary', dur: 35, km: 42, pax: 6, lug: 8, net: 420, disc: 8, img: 'https://images.unsplash.com/photo-1567899378494-47b22a2ae96a?auto=format&fit=crop&w=900&q=80', feats: ['VIP Lounge Access', 'Direct Jetty Drop-off', 'No Waiting Time'], direct: 1 },
        { id: 'trf_sin_sed', dest: 'dst_singapore', sup: 'sup_rideconn', ref: 'RC-SIN-SED', name: 'Changi Airport Private Sedan', type: 'airport', mode: 'private', cat: 'Business Sedan', model: 'Toyota Camry / E-Class', pickup: 'Changi Airport (SIN)', dropoff: 'Marina Bay / Orchard Hotel', dur: 25, km: 21, pax: 3, lug: 3, net: 46, disc: 8, img: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=900&q=80', feats: ['Flight Monitoring', 'Meet & Greet', 'All Tolls Included'], direct: 0 },
        { id: 'trf_sin_p2p', dest: 'dst_singapore', sup: 'sup_direct', ref: 'SIN-SNT-VAN', name: 'Hotel to Sentosa Private Van', type: 'point_to_point', mode: 'private', cat: 'Family MPV', model: 'Toyota Alphard', pickup: 'Singapore City Hotel', dropoff: 'Resorts World Sentosa', dur: 20, km: 12, pax: 6, lug: 5, net: 52, disc: 10, img: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=900&q=80', feats: ['Direct Drop-off', 'Infant Seat Optional', 'English-Speaking Driver'], direct: 1 },
        { id: 'trf_dps_van', dest: 'dst_bali', sup: 'sup_direct', ref: 'DPS-UBD-01', name: 'Bali Airport to Ubud Private MPV', type: 'airport', mode: 'private', cat: 'Comfort MPV', model: 'Toyota Innova Zenix', pickup: 'Ngurah Rai Airport (DPS)', dropoff: 'Ubud Resort / Villa', dur: 75, km: 38, pax: 5, lug: 5, net: 34, disc: 10, img: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=900&q=80', feats: ['Traditional Welcome', 'Cold Towels & Water', 'Air-Conditioned'], direct: 1 },
        { id: 'trf_par_cdg', dest: 'dst_paris', sup: 'sup_rideconn', ref: 'RC-PAR-CDG', name: 'CDG Airport Private Chauffeur', type: 'airport', mode: 'private', cat: 'Executive Sedan', model: 'Mercedes-Benz E-Class', pickup: 'Charles de Gaulle Airport (CDG)', dropoff: 'Central Paris (Zones 1–2)', dur: 45, km: 32, pax: 3, lug: 3, net: 82, disc: 8, img: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=900&q=80', feats: ['Arrival Hall Signboard', '60-min Free Wait', 'Wi-Fi & Chargers'], direct: 0 },
        { id: 'trf_tyo_hnd', dest: 'dst_tokyo', sup: 'sup_direct', ref: 'TYO-HND-01', name: 'Haneda Airport Private Alphard', type: 'airport', mode: 'private', cat: 'Luxury MPV', model: 'Toyota Alphard Executive', pickup: 'Tokyo Haneda Airport (HND)', dropoff: 'Ginza / Shinjuku / Shibuya Hotel', dur: 35, km: 22, pax: 5, lug: 5, net: 118, disc: 8, img: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=900&q=80', feats: ['Arrival Greeting', 'Bilingual Support', 'Expressway Tolls Included'], direct: 1 },
    ];
    const insertTransfer = db.prepare(`
    INSERT INTO transfers (id, destination_id, supplier_id, supplier_vehicle_ref, name, transfer_type, service_mode, vehicle_category, vehicle_model, pickup_location, dropoff_location, duration_minutes, distance_km, max_passengers, max_luggage, net_price_usd, return_discount_pct, image, features_json, cancellation_days, cancellation_policy, is_direct_contract, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'Free cancellation up to 24 hours before pickup.', ?, 'active')
  `);
    for (const t of transfersData) {
        insertTransfer.run(t.id, t.dest, t.sup, t.ref, t.name, t.type, t.mode, t.cat, t.model, t.pickup, t.dropoff, t.dur, t.km, t.pax, t.lug, t.net, t.disc, t.img, JSON.stringify(t.feats), t.direct);
        insertMapping.run(`map_${String(mapIdx++).padStart(3, '0')}`, 'transfer', t.sup, t.ref, t.name, t.id, t.name, t.dest, JSON.stringify({ vehicleCategory: t.cat, maxPassengers: t.pax }), 1.0, now);
    }
    // 6. Activities & Attractions + Ticket Categories
    const activitiesData = [
        {
            id: 'act_dxb_safari',
            dest: 'dst_dubai',
            sup: 'sup_direct',
            ref: 'DIR-DXB-SAF',
            slug: 'red-dune-desert-safari-bbq-dubai',
            name: 'Red Dune Desert Safari & Starlight BBQ',
            cat: 'Adventure',
            tourType: 'shared',
            dur: 6.5,
            rating: 4.9,
            reviews: 2140,
            shortDesc: 'Golden-hour dune bashing, sandboarding, camel ride, and live desert BBQ banquet under the stars.',
            desc: 'Escape into the sweeping Lahbab crimson dunes aboard a climate-controlled 4x4 Land Cruiser. Experience exhilarating dune bashing, sunset photo stops, sandboarding, henna artistry, and a lavish five-star camp dinner with Tanoura and fire performances.',
            meet: 'Complimentary hotel pickup in Dubai',
            imgs: [
                'https://images.unsplash.com/photo-1451337516015-6b6e9a44a8a3?auto=format&fit=crop&w=1200&q=80',
                'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1200&q=80',
            ],
            inc: ['Hotel Pickup & Drop-off (4x4)', '45-min Red Dune Bashing', 'Camel Ride & Sandboarding', 'BBQ Buffet Dinner & Soft Drinks', 'Live Cultural Shows'],
            exc: ['Quad biking (optional add-on)', 'Alcoholic beverages', 'Personal gratuities'],
            high: ['Sunset photography stop', 'VIP majlis seating upgrade', 'Family-friendly desert camp'],
            minAge: 3, maxAge: 11, ageText: 'Ages 3+ (infants under 3 travel free with restrictions)', pop: 1, badge: 'Most Popular',
            tickets: [
                { id: 'tkt_saf_std', name: 'Standard Camp Seating', desc: 'Shared 4x4 pickup, dune bashing & buffet BBQ dinner.', slots: ['14:30', '15:00'], adult: 42, child: 29, cap: 50, def: 1 },
                { id: 'tkt_saf_vip', name: 'VIP Table Service & Private Camp', desc: 'Reserved lounge table, served starter platter & priority entry.', slots: ['14:30', '15:00'], adult: 74, child: 49, cap: 24, def: 0 },
            ],
        },
        {
            id: 'act_dxb_burj',
            dest: 'dst_dubai',
            sup: 'sup_exphub',
            ref: 'EH-DXB-BK',
            slug: 'burj-khalifa-at-the-top-tickets',
            name: 'Burj Khalifa: At The Top (Levels 124 & 125)',
            cat: 'Attractions',
            tourType: 'ticket',
            dur: 2,
            rating: 4.85,
            reviews: 3420,
            shortDesc: 'Ascend the world’s tallest skyscraper for 360° panoramic skyline, desert, and ocean views.',
            desc: 'Ride one of the fastest elevators on Earth straight to the 124th and 125th floors of Burj Khalifa. Step out onto the open-air terrace, use high-powered telescopes, and take in unforgettable views over Downtown Dubai.',
            meet: 'At The Top Entrance, Lower Ground, Dubai Mall',
            imgs: [
                'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80',
                'https://images.unsplash.com/photo-1518684079-3c830dcef090?auto=format&fit=crop&w=1200&q=80',
            ],
            inc: ['Timed-entry ticket to Levels 124 & 125', 'High-speed elevator ascent', 'Open-air terrace access', 'Free Wi-Fi'],
            exc: ['Hotel transfers', 'Food & beverages', 'Level 148 Sky Lounge'],
            high: ['Instant mobile e-voucher', 'Prime sunset slots available', 'Skip ticket-counter queue'],
            minAge: 4, maxAge: 11, ageText: 'Children under 4 enter free', pop: 1, badge: 'Instant Ticket',
            tickets: [
                { id: 'tkt_bk_gen', name: 'Non-Prime Entry (124 & 125)', desc: 'Morning & late-evening panoramic observation access.', slots: ['09:00', '11:00', '13:30', '20:00'], adult: 46, child: 36, cap: 60, def: 1 },
                { id: 'tkt_bk_prm', name: 'Prime Sunset Hours', desc: 'Golden-hour entry from 16:00 to 18:30.', slots: ['16:00', '17:00', '17:30', '18:00'], adult: 68, child: 52, cap: 35, def: 0 },
            ],
        },
        {
            id: 'act_dxb_yacht',
            dest: 'dst_dubai',
            sup: 'sup_direct',
            ref: 'DIR-DXB-YCT',
            slug: 'dubai-marina-sunset-yacht-cruise',
            name: 'Dubai Marina & Atlantis Sunset Yacht Cruise',
            cat: 'Sightseeing',
            tourType: 'shared',
            dur: 2.5,
            rating: 4.88,
            reviews: 620,
            shortDesc: 'Cruise past Ain Dubai, JBR, and Atlantis The Palm aboard a sleek 65-ft luxury yacht.',
            desc: 'Set sail from Dubai Harbour as golden light illuminates the Marina skyline. Relax on the shaded upper deck with chilled mocktails, live acoustic playlists, and freshly grilled BBQ skewers.',
            meet: 'Gate A, Dubai Harbour Marina',
            imgs: [
                'https://images.unsplash.com/photo-1567899378494-47b22a2ae96a?auto=format&fit=crop&w=1200&q=80',
                'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80',
            ],
            inc: ['2.5-hour luxury yacht cruise', 'Live BBQ buffet & soft drinks', 'Red carpet boarding', 'Safety equipment'],
            exc: ['Hotel transfers', 'Alcoholic drinks'],
            high: ['Atlantis & Ain Dubai photo route', 'Upper-deck panoramic seating', 'Instant confirmation'],
            minAge: 3, maxAge: 11, ageText: 'All ages welcome', pop: 1, badge: 'New',
            tickets: [
                { id: 'tkt_yct_std', name: 'Sunset Shared Cruise', desc: 'Includes live BBQ & soft refreshments.', slots: ['16:30', '17:30'], adult: 58, child: 38, cap: 40, def: 1 },
            ],
        },
        {
            id: 'act_mle_reef',
            dest: 'dst_maldives',
            sup: 'sup_direct',
            ref: 'DIR-MLE-REEF',
            slug: 'maldives-coral-reef-manta-snorkel',
            name: 'Coral Gardens & Manta Ray Snorkel Safari',
            cat: 'Adventure',
            tourType: 'shared',
            dur: 3.5,
            rating: 4.94,
            reviews: 310,
            shortDesc: 'Guided speedboat reef expedition visiting three vibrant coral sites and sandbank picnic.',
            desc: 'Accompanied by a certified marine biologist, explore crystal-clear lagoons teeming with sea turtles, reef fish, and seasonal manta rays before unwinding on an untouched mid-ocean sandbank.',
            meet: 'Resort Water Sports Jetty',
            imgs: [
                'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80',
                'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1200&q=80',
            ],
            inc: ['Snorkel mask, fins & life vest', 'Marine biologist guide', 'Tropical fruit & towels', 'GoPro underwater photos'],
            exc: ['Seaplane transfer', 'Private boat upgrade'],
            high: ['3 pristine reef stops', 'Small-group limit (12 guests)', 'Turtle & ray sightings'],
            minAge: 6, maxAge: 12, ageText: 'Ages 6+ recommended', pop: 1, badge: 'Eco Certified',
            tickets: [
                { id: 'tkt_mle_snk', name: 'Guided Reef Safari', desc: 'Equipment & refreshments included.', slots: ['09:00', '13:30'], adult: 95, child: 62, cap: 18, def: 1 },
            ],
        },
        {
            id: 'act_sin_gardens',
            dest: 'dst_singapore',
            sup: 'sup_exphub',
            ref: 'EH-SIN-GBTB',
            slug: 'gardens-by-the-bay-cloud-forest',
            name: 'Gardens by the Bay: Cloud Forest & Flower Dome',
            cat: 'Attractions',
            tourType: 'ticket',
            dur: 3,
            rating: 4.86,
            reviews: 1890,
            shortDesc: 'Step into misty indoor waterfalls, rare orchids, and the iconic Supertree Observatory.',
            desc: 'Marvel at one of the world’s largest glass greenhouses and stroll along suspended aerial walkways surrounded by lush cloud-forest vegetation and seasonal botanical displays.',
            meet: '18 Marina Gardens Dr, Singapore',
            imgs: [
                'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1200&q=80',
                'https://images.unsplash.com/photo-1565967511849-76a60a516170?auto=format&fit=crop&w=1200&q=80',
            ],
            inc: ['Flower Dome entry', 'Cloud Forest entry', 'Digital audio highlights'],
            exc: ['OCBC Skyway', 'Hotel transfers'],
            high: ['Direct QR entry', 'Rain-proof attraction', 'Ideal for all ages'],
            minAge: 3, maxAge: 12, ageText: 'Under 3 enters free', pop: 1, badge: 'Skip the Line',
            tickets: [
                { id: 'tkt_sin_g1', name: 'Dual Conservatory Pass', desc: 'Flower Dome + Cloud Forest combo.', slots: ['09:00', '11:00', '14:00', '16:30'], adult: 34, child: 22, cap: 80, def: 1 },
            ],
        },
        {
            id: 'act_sin_uss',
            dest: 'dst_singapore',
            sup: 'sup_exphub',
            ref: 'EH-SIN-USS',
            slug: 'universal-studios-singapore-day-pass',
            name: 'Universal Studios Singapore Full-Day Ticket',
            cat: 'Theme Parks',
            tourType: 'ticket',
            dur: 8,
            rating: 4.84,
            reviews: 2740,
            shortDesc: 'Unlimited rides across 7 blockbuster themed zones on Sentosa Island.',
            desc: 'Spend an unforgettable day tackling Battlestar Galactica, Transformers 3D, Jurassic Park Rapids, and live stunt spectaculars across seven immersive movie zones.',
            meet: 'Resorts World Sentosa Main Gate',
            imgs: [
                'https://images.unsplash.com/photo-1513889961551-628c1e5e2ee9?auto=format&fit=crop&w=1200&q=80',
            ],
            inc: ['Full-day park admission', 'All shows & rides'],
            exc: ['Express Pass upgrade', 'Meals & lockers'],
            high: ['Instant mobile ticket', 'Family favorite on Sentosa'],
            minAge: 4, maxAge: 12, ageText: 'Children under 4 free', pop: 1, badge: 'Theme Park',
            tickets: [
                { id: 'tkt_uss_1', name: '1-Day Dated Admission', desc: 'Full-day entry to all 7 zones.', slots: ['10:00'], adult: 58, child: 44, cap: 100, def: 1 },
                { id: 'tkt_uss_exp', name: 'Admission + Express Pass', desc: 'One-time priority queue access per ride.', slots: ['10:00'], adult: 112, child: 96, cap: 40, def: 0 },
            ],
        },
        {
            id: 'act_dps_temple',
            dest: 'dst_bali',
            sup: 'sup_direct',
            ref: 'DIR-DPS-ULW',
            slug: 'uluwatu-cliff-temple-kecak-fire-dance',
            name: 'Uluwatu Temple & Sunset Kecak Fire Dance',
            cat: 'City Tours',
            tourType: 'private',
            dur: 6,
            rating: 4.92,
            reviews: 880,
            shortDesc: 'Private chauffeur tour to Bali’s dramatic cliffside temple with golden-hour Kecak performance.',
            desc: 'Journey south past limestone coves to the perched sea temple of Uluwatu. Witness traditional Balinese Kecak fire dancers chanting against a blazing Indian Ocean sunset before optional seafood dining on Jimbaran Bay.',
            meet: 'Private pickup from your Bali hotel',
            imgs: [
                'https://images.unsplash.com/photo-1555400038-63f5ba517a47?auto=format&fit=crop&w=1200&q=80',
                'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80',
            ],
            inc: ['Private AC car & driver-guide', 'Temple entrance ticket', 'Kecak Fire Dance ticket', 'Sarong rental & bottled water'],
            exc: ['Jimbaran dinner (payable locally)', 'Personal shopping'],
            high: ['Private flexible pace', 'Dramatic sunset cliff views'],
            minAge: 3, maxAge: 11, ageText: 'All ages welcome', pop: 1, badge: 'Private Tour',
            tickets: [
                { id: 'tkt_dps_k1', name: 'Private Guided Experience', desc: 'Includes temple & Kecak amphitheater tickets.', slots: ['14:00', '15:00'], adult: 48, child: 30, cap: 30, def: 1 },
            ],
        },
        {
            id: 'act_par_seine',
            dest: 'dst_paris',
            sup: 'sup_exphub',
            ref: 'EH-PAR-SEINE',
            slug: 'seine-river-illuminations-dinner-cruise',
            name: 'Seine River Glass-Boat Dinner Cruise',
            cat: 'Sightseeing',
            tourType: 'shared',
            dur: 2.5,
            rating: 4.83,
            reviews: 1410,
            shortDesc: 'Three-course French gastronomy gliding past the Louvre, Notre-Dame & sparkling Eiffel Tower.',
            desc: 'Board an all-glass river cruiser at Port de la Bourdonnais for panoramic dining as Paris illuminates after dusk, complete with live musicians and curated French wine pairings.',
            meet: 'Ponton N°5, Port de la Bourdonnais, Paris',
            imgs: [
                'https://images.unsplash.com/photo-1499856871958-5b9627545d1a?auto=format&fit=crop&w=1200&q=80',
                'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=80',
            ],
            inc: ['2.5-hour illuminated Seine cruise', '3-course gourmet menu', 'Champagne aperitif', 'Live music'],
            exc: ['Hotel transfers', 'Additional vintage wines'],
            high: ['Guaranteed Eiffel Tower sparkle view', 'Window-seat upgrade available'],
            minAge: 4, maxAge: 11, ageText: 'Smart casual dress code', pop: 1, badge: 'Romantic',
            tickets: [
                { id: 'tkt_par_sn1', name: 'Privilege Window Table', desc: 'Three-course menu, champagne & riverside window seat.', slots: ['18:30', '20:30'], adult: 108, child: 64, cap: 36, def: 1 },
            ],
        },
        {
            id: 'act_tyo_fuji',
            dest: 'dst_tokyo',
            sup: 'sup_direct',
            ref: 'DIR-TYO-FUJI',
            slug: 'mt-fuji-hakone-lake-ashi-day-tour',
            name: 'Mt. Fuji, Hakone Ropeway & Lake Ashi Tour',
            cat: 'Excursions',
            tourType: 'shared',
            dur: 10,
            rating: 4.89,
            reviews: 1120,
            shortDesc: 'Full-day guided journey to Mt. Fuji 5th Station, volcanic Owakudani valley & Lake Ashi cruise.',
            desc: 'Depart Tokyo aboard a luxury coach to Japan’s most revered peak. Ascend to the 5th Station, cruise Lake Ashi aboard a sightseeing vessel, and glide over volcanic valleys via the Hakone Ropeway.',
            meet: 'Ginza / Shinjuku Central Departure Hub',
            imgs: [
                'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=1200&q=80',
                'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1200&q=80',
            ],
            inc: ['Round-trip luxury coach', 'English-speaking guide', 'Lake Ashi cruise ticket', 'Hakone Ropeway ticket'],
            exc: ['Lunch (optional upgrade)', 'Personal expenses'],
            high: ['Iconic Mt. Fuji viewpoints', 'Return bullet train option'],
            minAge: 3, maxAge: 11, ageText: 'All ages welcome', pop: 1, badge: 'Full Day',
            tickets: [
                { id: 'tkt_tyo_f1', name: 'Guided Day Tour (Coach)', desc: 'Full itinerary with Lake Ashi cruise & ropeway.', slots: ['07:30', '08:00'], adult: 92, child: 68, cap: 38, def: 1 },
                { id: 'tkt_tyo_f2', name: 'Tour + Shinkansen Return', desc: 'Includes Japanese lunch & bullet train return to Tokyo.', slots: ['07:30'], adult: 148, child: 102, cap: 20, def: 0 },
            ],
        },
    ];
    const insertActivity = db.prepare(`
    INSERT INTO activities (id, destination_id, supplier_id, supplier_activity_ref, slug, name, category, tour_type, duration_hours, rating, review_count, short_description, description, meeting_point, images_json, inclusions_json, exclusions_json, highlights_json, child_age_min, child_age_max, age_restriction, cancellation_days, cancellation_policy, instant_confirmation, is_popular, badge, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'Free cancellation up to 24 hours before start time.', 1, ?, ?, 'active')
  `);
    const insertTicket = db.prepare(`
    INSERT INTO activity_tickets (id, activity_id, name, description, time_slots_json, adult_net_usd, child_net_usd, daily_capacity, is_default)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
    for (const a of activitiesData) {
        insertActivity.run(a.id, a.dest, a.sup, a.ref, a.slug, a.name, a.cat, a.tourType, a.dur, a.rating, a.reviews, a.shortDesc, a.desc, a.meet, JSON.stringify(a.imgs), JSON.stringify(a.inc), JSON.stringify(a.exc), JSON.stringify(a.high), a.minAge, a.maxAge, a.ageText, a.pop, a.badge);
        for (const tk of a.tickets) {
            insertTicket.run(tk.id, a.id, tk.name, tk.desc, JSON.stringify(tk.slots), tk.adult, tk.child, tk.cap, tk.def);
        }
        insertMapping.run(`map_${String(mapIdx++).padStart(3, '0')}`, 'activity', a.sup, a.ref, a.name, a.id, a.name, a.dest, JSON.stringify({ category: a.cat, tourType: a.tourType }), 1.0, now);
    }
    // 7. Pricing & Markup Rules (Hierarchical)
    const insertRule = db.prepare(`
    INSERT INTO markup_rules (id, name, scope, category, destination_id, supplier_id, product_id, markup_type, markup_value, min_margin_usd, priority, valid_from, valid_to, is_active, description, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, 1, ?, ?, ?)
  `);
    insertRule.run('mk_global', 'Standard DMC Margin', 'global', null, null, null, null, 'percentage', 12, 5, 10, 'Baseline 12% consumer margin applied when no specific rule matches.', now, now);
    insertRule.run('mk_cat_trf', 'Transfers Margin', 'category', 'transfer', null, null, null, 'percentage', 15, 8, 20, '15% margin on private and shared ground transfers.', now, now);
    insertRule.run('mk_cat_act', 'Activities & Attractions Margin', 'category', 'activity', null, null, null, 'percentage', 16, 6, 20, '16% retail margin across tours and attraction tickets.', now, now);
    insertRule.run('mk_dst_mle', 'Maldives Luxury Margin', 'destination', null, 'dst_maldives', null, null, 'percentage', 14, 40, 30, 'Destination-specific margin override for Maldives island packages.', now, now);
    insertRule.run('mk_sup_dir', 'Direct Contract Advantage', 'supplier', null, null, 'sup_direct', null, 'percentage', 10, 10, 40, 'Competitive 10% margin on directly contracted inventory.', now, now);
    insertRule.run('mk_prd_burj', 'Burj Khalifa Fixed Convenience Fee', 'product', 'activity', null, null, 'act_dxb_burj', 'fixed', 12, 12, 50, 'Flat $12 service markup on Burj Khalifa attraction tickets.', now, now);
    // 8. Promo Codes
    const insertPromo = db.prepare(`
    INSERT INTO promo_codes (id, code, title, description, discount_type, discount_value, max_discount_usd, min_spend_usd, applicable_category, usage_limit, used_count, valid_from, valid_to, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1000, ?, '2025-01-01', '2028-12-31', 1)
  `);
    insertPromo.run('prm_1', 'SOLARA10', '10% Off Your Journey', 'Save 10% (up to $150) on hotels, transfers, or activities.', 'percentage', 10, 150, 100, null, 42);
    insertPromo.run('prm_2', 'BUNDLE15', '15% Off Multi-Service Cart', 'Build your trip: 15% off carts above $300.', 'percentage', 15, 250, 300, null, 18);
    insertPromo.run('prm_3', 'TRANSFER20', '$20 Off Airport Transfers', 'Instant $20 off any private or shared transfer over $45.', 'fixed', 20, 20, 45, 'transfer', 27);
    insertPromo.run('prm_4', 'FIRST50', '$50 Welcome Credit', 'Take $50 off your first booking above $250.', 'fixed', 50, 50, 250, null, 63);
    // 9. Special Offers / Promotional Banners
    const insertOffer = db.prepare(`
    INSERT INTO special_offers (id, title, subtitle, promo_code, badge, category, destination_slug, discount_label, image, cta_label, cta_link, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);
    insertOffer.run('off_1', 'Dubai Winter Escape', 'Bundle Palm Jumeirah stays with private DXB transfers & Desert Safari.', 'BUNDLE15', 'Save 15%', 'hotel', 'dubai', 'UP TO 15% OFF', 'https://images.unsplash.com/photo-1518684079-3c830dcef090?auto=format&fit=crop&w=1000&q=80', 'Explore Dubai', '/hotels?destination=dubai');
    insertOffer.run('off_2', 'Maldives Overwater Season', 'Direct-contract half board & all-inclusive lagoon villas.', 'SOLARA10', 'Direct Rate', 'hotel', 'maldives', '10% OFF CODE', 'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?auto=format&fit=crop&w=1000&q=80', 'View Villas', '/hotels?destination=maldives');
    insertOffer.run('off_3', 'Seamless Chauffeur Transfers', 'Lock in airport meet & greet with flight monitoring.', 'TRANSFER20', 'Flat $20 Off', 'transfer', 'dubai', '$20 OFF', 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1000&q=80', 'Book Transfers', '/transfers');
    // 10. Sample Confirmed Booking for demo customer (future dates)
    const futureCheckIn = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
    const futureCheckOut = new Date(Date.now() + 17 * 86400000).toISOString().slice(0, 10);
    const futureSafari = new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10);
    db.prepare(`
    INSERT INTO bookings (
      id, booking_reference, user_id, cart_id, status, currency, fx_rate,
      subtotal_net_usd, total_markup_usd, subtotal_selling_usd, promo_code, discount_usd,
      tax_usd, total_usd, total_display, customer_json, passengers_json, special_requests,
      payment_status, created_at, updated_at
    ) VALUES (?, ?, ?, NULL, 'confirmed', 'USD', 1.0, 1027, 111.12, 1138.12, 'SOLARA10', 113.81, 51.22, 1075.53, 1075.53, ?, ?, ?, 'paid', ?, ?)
  `).run('bkg_demo_001', 'SLR-DEMO99', 'usr_demo_guest', JSON.stringify({
        firstName: 'Aria',
        lastName: 'Patel',
        email: 'guest@solaradmc.com',
        phone: '+971 50 482 1920',
        nationality: 'United Arab Emirates',
        city: 'Dubai',
        country: 'UAE',
    }), JSON.stringify([
        { fullName: 'Aria Patel', type: 'Adult', passport: 'N4829102' },
        { fullName: 'Rohan Patel', type: 'Adult', passport: 'N4829103' },
    ]), 'High floor sea-view room if possible, vegetarian dinner option for safari.', now, now);
    const insertBookingItem = db.prepare(`
    INSERT INTO booking_items (
      id, booking_id, category, supplier_id, supplier_name, supplier_booking_ref,
      internal_product_id, product_name, subtitle, image, destination_name,
      travel_date, end_date, quantity, details_json, guests_json,
      net_price_usd, markup_usd, selling_price_usd, tax_usd, total_usd,
      cancellation_policy, is_refundable, cancellation_days, availability_ref, status, voucher_code, created_at
    ) VALUES (?, 'bkg_demo_001', ?, ?, ?, ?, ?, ?, ?, ?, 'Dubai', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 'confirmed', ?, ?)
  `);
    insertBookingItem.run('bi_demo_1', 'hotel', 'sup_direct', 'Solara Direct Contracting', 'SOLA-8821A', 'htl_dxb_palm', 'Aurelia Palm Grand Resort & Spa', 'Deluxe Sea View King · Bed & Breakfast · 3 night(s)', 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80', futureCheckIn, futureCheckOut, 1, JSON.stringify({ roomName: 'Deluxe Sea View King', boardBasis: 'Bed & Breakfast', nights: 3, rooms: 1, adults: 2, children: 0 }), JSON.stringify({ leadGuest: 'Aria Patel' }), 885, 88.5, 973.5, 48.68, 1022.18, 'Free cancellation up to 3 days prior to check-in.', 3, 'SOLA-RV-11A', 'VCH-DXB01', now);
    insertBookingItem.run('bi_demo_2', 'transfer', 'sup_direct', 'Solara Direct Contracting', 'SOLA-4410T', 'trf_dxb_sedan', 'Dubai Airport Executive Sedan', 'Private One-Way · Dubai International Airport (DXB) → Aurelia Palm Grand Resort', 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=900&q=80', futureCheckIn, null, 1, JSON.stringify({ vehicleModel: 'Mercedes-Benz E-Class', flightNumber: 'EK 204', pickupTime: '14:30', pickupLocation: 'DXB Terminal 3', dropoffLocation: 'Aurelia Palm Grand Resort', passengers: 2 }), JSON.stringify({ leadGuest: 'Aria Patel' }), 58, 10, 68, 3.4, 71.4, 'Free cancellation up to 24 hours before pickup.', 1, 'SOLA-RV-22T', 'VCH-TRF02', now);
    insertBookingItem.run('bi_demo_3', 'activity', 'sup_direct', 'Solara Direct Contracting', 'SOLA-7712X', 'act_dxb_safari', 'Red Dune Desert Safari & Starlight BBQ', 'Standard Camp Seating · 15:00 · 2 Adult(s)', 'https://images.unsplash.com/photo-1451337516015-6b6e9a44a8a3?auto=format&fit=crop&w=1200&q=80', futureSafari, null, 2, JSON.stringify({ ticketName: 'Standard Camp Seating', timeSlot: '15:00', adults: 2, children: 0, meetingPoint: 'Hotel Lobby Pickup' }), JSON.stringify({ leadGuest: 'Aria Patel' }), 84, 12.62, 96.62, 4.83, 101.45, 'Free cancellation up to 24 hours before start time.', 1, 'SOLA-RV-33X', 'VCH-ACT03', now);
    db.prepare(`
    INSERT INTO payments (id, booking_id, idempotency_key, method, provider, provider_ref, card_brand, card_last4, amount_usd, amount_display, currency, status, created_at)
    VALUES ('pay_demo_1', 'bkg_demo_001', 'seed_idem_001', 'card', 'SolaraPay Gateway (Sandbox)', 'TXN-DEMO88', 'Visa', '4242', 1075.53, 1075.53, 'USD', 'succeeded', ?)
  `).run(now);
}
//# sourceMappingURL=seed.js.map