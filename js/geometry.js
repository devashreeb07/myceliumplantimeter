/**
 * Pure geometry helpers for polygon construction and planimeter area calculations.
 */

export function distance(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.hypot(dx, dy);
}

export function polylineLength(points, closed = false) {
  if (points.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < points.length - 1; i += 1) {
    total += distance(points[i], points[i + 1]);
  }
  if (closed && points.length > 2) {
    total += distance(points[points.length - 1], points[0]);
  }
  return total;
}

/**
 * Signed polygon area using the shoelace formula.
 * Positive values indicate clockwise orientation in screen coordinates.
 */
export function signedPolygonArea(points) {
  if (points.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return sum * 0.5;
}

export function polygonArea(points) {
  return Math.abs(signedPolygonArea(points));
}

export function polygonCentroid(points) {
  if (points.length === 0) return { x: 0, y: 0 };
  if (points.length < 3) {
    const avgX = points.reduce((acc, p) => acc + p.x, 0) / points.length;
    const avgY = points.reduce((acc, p) => acc + p.y, 0) / points.length;
    return { x: avgX, y: avgY };
  }

  let twiceArea = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const cross = a.x * b.y - b.x * a.y;
    twiceArea += cross;
    cx += (a.x + b.x) * cross;
    cy += (a.y + b.y) * cross;
  }

  if (Math.abs(twiceArea) < 1e-6) {
    return { x: points[0].x, y: points[0].y };
  }

  const factor = 1 / (3 * twiceArea);
  return { x: cx * factor, y: cy * factor };
}

function orientation(a, b, c) {
  const val = (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y);
  if (Math.abs(val) < 1e-6) return 0;
  return val > 0 ? 1 : 2;
}

function onSegment(a, b, c) {
  return (
    b.x <= Math.max(a.x, c.x) + 1e-6 &&
    b.x + 1e-6 >= Math.min(a.x, c.x) &&
    b.y <= Math.max(a.y, c.y) + 1e-6 &&
    b.y + 1e-6 >= Math.min(a.y, c.y)
  );
}

export function segmentsIntersect(p1, q1, p2, q2) {
  const o1 = orientation(p1, q1, p2);
  const o2 = orientation(p1, q1, q2);
  const o3 = orientation(p2, q2, p1);
  const o4 = orientation(p2, q2, q1);

  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && onSegment(p1, p2, q1)) return true;
  if (o2 === 0 && onSegment(p1, q2, q1)) return true;
  if (o3 === 0 && onSegment(p2, p1, q2)) return true;
  if (o4 === 0 && onSegment(p2, q1, q2)) return true;
  return false;
}

export function isPointInPolygon(point, polygon) {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Checks whether a closed polygon has any intersecting non-adjacent edges.
 */
export function hasSelfIntersection(points) {
  const n = points.length;
  if (n < 4) return false;

  for (let i = 0; i < n; i += 1) {
    const a1 = points[i];
    const a2 = points[(i + 1) % n];

    for (let j = i + 1; j < n; j += 1) {
      // Skip same edge and adjacent edges sharing a vertex
      if (j === i || j === (i + 1) % n || (i === 0 && j === n - 1)) {
        continue;
      }
      const b1 = points[j];
      const b2 = points[(j + 1) % n];
      if (segmentsIntersect(a1, a2, b1, b2)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Validates a closed polygon for minimum distinct nodes, non-zero area,
 * and absence of self-intersecting edges.
 */
export function validatePolygon(points) {
  if (!Array.isArray(points) || points.length < 3) {
    return {
      valid: false,
      area: 0,
      reason: "Place at least 3 nodes before closing the polygon.",
    };
  }

  const uniqueKeys = new Set(points.map((p) => `${p.x},${p.y}`));
  if (uniqueKeys.size < 3) {
    return {
      valid: false,
      area: 0,
      reason: "Polygon needs at least 3 distinct node positions.",
    };
  }

  if (hasSelfIntersection(points)) {
    return {
      valid: false,
      area: 0,
      reason: "Invalid polygon: edges cannot cross or intersect each other.",
    };
  }

  const area = polygonArea(points);
  if (area < 0.01) {
    return {
      valid: false,
      area: 0,
      reason: "Invalid polygon: nodes are collinear (zero enclosed area).",
    };
  }

  return { valid: true, area, reason: null };
}

/**
 * Shortest distance from point p to line segment ab.
 */
export function pointToSegmentDistance(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) return distance(p, a);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return distance(p, { x: a.x + t * dx, y: a.y + t * dy });
}

/**
 * Returns true if a circle (center + radius) is inside the polygon or
 * intersects any of its edges.
 */
export function doesPolygonTouchCircle(polygon, center, radius = 0) {
  if (!Array.isArray(polygon) || polygon.length < 3) return false;
  if (isPointInPolygon(center, polygon)) return true;

  const n = polygon.length;
  for (let i = 0; i < n; i += 1) {
    const a = polygon[i];
    const b = polygon[(i + 1) % n];
    if (pointToSegmentDistance(center, a, b) <= radius) {
      return true;
    }
  }
  return false;
}
