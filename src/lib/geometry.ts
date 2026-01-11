import * as THREE from "three";

/**
 * Calculates the volume of a THREE.BufferGeometry.
 * The geometry must be a watertight, manifold mesh.
 * The volume is returned in cm³, assuming model units are mm.
 * @param geometry The THREE.BufferGeometry to process.
 * @returns The volume in cubic centimeters.
 */
export function calculateVolume(geometry: THREE.BufferGeometry): number {
  if (!geometry.isBufferGeometry) {
    throw new Error("Input is not a BufferGeometry");
  }

  const position = geometry.attributes.position;
  if (!position) {
    return 0;
  }

  let volume = 0;
  const p1 = new THREE.Vector3();
  const p2 = new THREE.Vector3();
  const p3 = new THREE.Vector3();

  if (geometry.index) {
    const index = geometry.index;
    for (let i = 0; i < index.count; i += 3) {
      p1.fromBufferAttribute(position, index.getX(i + 0));
      p2.fromBufferAttribute(position, index.getX(i + 1));
      p3.fromBufferAttribute(position, index.getX(i + 2));
      volume += signedVolumeOfTriangle(p1, p2, p3);
    }
  } else {
    for (let i = 0; i < position.count; i += 3) {
      p1.fromBufferAttribute(position, i + 0);
      p2.fromBufferAttribute(position, i + 1);
      p3.fromBufferAttribute(position, i + 2);
      volume += signedVolumeOfTriangle(p1, p2, p3);
    }
  }

  // Convert from mm³ to cm³
  return Math.abs(volume / 1000);
}

function signedVolumeOfTriangle(p1: THREE.Vector3, p2: THREE.Vector3, p3: THREE.Vector3): number {
  return p1.dot(p2.cross(p3)) / 6.0;
}

/**
 * Gets the dimensions of a THREE.BufferGeometry.
 * @param geometry The THREE.BufferGeometry to process.
 * @returns An object with width, height, and depth in model units (assumed to be mm).
 */
export function getModelDimensions(geometry: THREE.BufferGeometry): { width: number, height: number, depth: number } {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;

  if (!box) {
    return { width: 0, height: 0, depth: 0 };
  }

  const size = new THREE.Vector3();
  box.getSize(size);

  return { width: size.x, depth: size.y, height: size.z };
}
