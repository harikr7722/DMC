import { getDb, parseJson } from '../db/database.js';
const BOARD_BASIS_MAP = {
    RO: 'Room Only',
    'ROOM ONLY': 'Room Only',
    EP: 'Room Only',
    BB: 'Bed & Breakfast',
    'B&B': 'Bed & Breakfast',
    'BED AND BREAKFAST': 'Bed & Breakfast',
    'BREAKFAST INCLUDED': 'Bed & Breakfast',
    HB: 'Half Board',
    'HALF BOARD': 'Half Board',
    FB: 'Full Board',
    'FULL BOARD': 'Full Board',
    AI: 'All Inclusive',
    'ALL INCLUSIVE': 'All Inclusive',
    'ULTRA AI': 'Ultra All Inclusive',
};
export function normalizeBoardBasis(raw) {
    const key = raw.trim().toUpperCase();
    return BOARD_BASIS_MAP[key] ?? raw.trim();
}
export function resolveInternalProductId(category, supplierId, supplierProductId, fallbackInternalId) {
    const db = getDb();
    const row = db
        .prepare(`SELECT id, internal_product_id FROM product_mappings
       WHERE category = ? AND supplier_id = ? AND supplier_product_id = ? AND status = 'mapped'`)
        .get(category, supplierId, supplierProductId);
    if (row) {
        return {
            internalProductId: row.internal_product_id,
            mapped: true,
            mappingId: row.id,
        };
    }
    return {
        internalProductId: fallbackInternalId,
        mapped: false,
        mappingId: null,
    };
}
export function listMappings(filters) {
    const db = getDb();
    const clauses = [];
    const params = [];
    if (filters?.category) {
        clauses.push('category = ?');
        params.push(filters.category);
    }
    if (filters?.supplierId) {
        clauses.push('supplier_id = ?');
        params.push(filters.supplierId);
    }
    if (filters?.status) {
        clauses.push('status = ?');
        params.push(filters.status);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db
        .prepare(`SELECT * FROM product_mappings ${where} ORDER BY category, internal_product_name, supplier_id`)
        .all(...params);
    return rows.map((r) => ({
        id: r.id,
        category: r.category,
        supplierId: r.supplier_id,
        supplierProductId: r.supplier_product_id,
        supplierProductName: r.supplier_product_name,
        internalProductId: r.internal_product_id,
        internalProductName: r.internal_product_name,
        destinationId: r.destination_id,
        mappingMetadata: parseJson(r.mapping_metadata_json, {}),
        confidenceScore: r.confidence_score,
        status: r.status,
        updatedAt: r.updated_at,
    }));
}
//# sourceMappingURL=mappingEngine.js.map