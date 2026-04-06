import React, {
    useState,
    Suspense,
    useEffect,
    useMemo,
    useRef,
} from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei/native';
import { Canvas } from '@react-three/fiber/native';
import { Asset } from 'expo-asset';

/**
 * Eğer modelde sağ-sol ters davranıyorsa bunu true/false değiştir.
 * false  -> mevcut eşiklerle çalışır
 * true   -> X ekseni aynalanır
 */
const MODEL_X_IS_MIRRORED = false;

/**
 * Değeri 0-1 aralığına sıkıştır
 */
function clamp01(v) {
    return Math.max(0, Math.min(1, v));
}

/**
 * Lokal koordinatı model bbox'una göre normalize eder
 */
function normalizePoint(localPoint, bbox) {
    const size = new THREE.Vector3();
    bbox.getSize(size);

    const nx = size.x !== 0 ? (localPoint.x - bbox.min.x) / size.x : 0.5;
    const ny = size.y !== 0 ? (localPoint.y - bbox.min.y) / size.y : 0.5;
    const nz = size.z !== 0 ? (localPoint.z - bbox.min.z) / size.z : 0.5;

    return {
        x: clamp01(MODEL_X_IS_MIRRORED ? 1 - nx : nx),
        y: clamp01(ny),
        z: clamp01(nz),
    };
}

/**
 * Normalize edilmiş noktanın hangi anatomi bölgesine denk geldiğini bulur
 */
function detectRegionFromNormalizedPoint(n) {
    const { x, y, z } = n;

    // merkeze uzaklıklar
    const centerX = Math.abs(x - 0.5);
    const centerZ = Math.abs(z - 0.5);

    /**
     * Genel varsayımlar:
     * - y arttıkça başa yaklaşıyoruz
     * - x < 0.5 -> ekranın solu
     * - x > 0.5 -> ekranın sağı
     *
     * Bu modelde önceki denemende:
     * - kalp x > 0 tarafına denk geliyordu
     * - karaciğer x < 0 tarafına denk geliyordu
     * Buradaki eşikler o mantık korunarak yazıldı.
     */

    // 1) BAŞ
    if (y >= 0.90) {
        return 'brain';
    }

    // 2) GÖZ / KULAK / BURUN / YÜZ = KBB üst bölgesi
    if (y >= 0.82 && y < 0.90) {
        return 'kbb';
    }

    // 3) BOĞAZ / ÜST SOLUNUM
    if (y >= 0.75 && y < 0.82) {
        return 'kbb';
    }

    // 4) OMUZ / KOL ÜST KAS BÖLGESİ
    if (y >= 0.58 && centerX > 0.32) {
        return 'muscle_arm';
    }

    // 5) GÖĞÜS BÖLGESİ
    if (y >= 0.58 && y < 0.75) {
        // Kalp: göğüs merkezinin biraz sağında (modelin anatomik yönüne göre)
        if (x > 0.50 && x < 0.66 && centerX < 0.16) {
            return 'heart';
        }

        // Göğüs merkezi = akciğer
        if (centerX <= 0.22) {
            return 'lung';
        }

        // Kola taşmışsa
        return 'muscle_arm';
    }

    // 6) ÜST KARIN / YAN GÖVDE
    if (y >= 0.44 && y < 0.58) {
        // Dış yanlara çok gidildiyse kol-kemik hattı gibi düşün
        if (centerX > 0.34) {
            return 'bone_arm';
        }

        // Yan + derinlik farkı varsa böbrek şansı
        // Özellikle model hafif çevrilirse böbreğe daha iyi yaklaşır
        if (centerX > 0.14 && centerX < 0.27 && centerZ > 0.08) {
            return 'kidney';
        }

        // Karaciğer anatomik olarak sağ tarafta, önden bakınca ekranın solunda görünür
        if (x < 0.46) {
            return 'liver';
        }

        // Mide daha çok ekranın sağ-orta kısmına denk gelir
        if (x >= 0.46 && x <= 0.68) {
            return 'stomach';
        }

        return 'stomach';
    }

    // 7) ALT KARIN = BAĞIRSAK
    if (y >= 0.28 && y < 0.44) {
        if (centerX > 0.34) {
            return 'bone_arm';
        }
        return 'intestine';
    }

    // 8) PELVİS
    if (y >= 0.18 && y < 0.28) {
        if (centerX > 0.32) {
            return 'bone_arm';
        }
        return 'bone_pelvis';
    }

    // 9) ÜST BACAK
    if (y >= 0.07 && y < 0.18) {
        return 'muscle_leg';
    }

    // 10) ALT BACAK / KAVAL
    return 'bone_shin';
}

function Model({ url, onRegionSelect, clickPoint, setClickPoint }) {
    const { scene } = useGLTF(url);
    const groupRef = useRef();

    /**
     * Model bbox hesaplanıyor
     */
    const modelBBox = useMemo(() => {
        if (!scene) return null;

        // THREE.js nesnelerini (scene) R3F içinde clone'lamak unmount hatalarına (__r3f undefined) 
        // yol açabildiği için doğrudan orijinal objeden bounding box hesaplıyoruz.
        const box = new THREE.Box3().setFromObject(scene);
        return box;
    }, [scene]);

    const handlePointerDown = (e) => {
        e.stopPropagation();

        if (!groupRef.current || !modelBBox) return;

        // World point'i local point'e çevir
        const localPoint = groupRef.current.worldToLocal(e.point.clone());

        // Marker'ı local koordinata koy
        setClickPoint(localPoint.clone());

        // Normalize et
        const normalized = normalizePoint(localPoint, modelBBox);

        // Bölgeyi tespit et
        const regionId = detectRegionFromNormalizedPoint(normalized);

        console.log('[3D Model] Local Point:', {
            x: localPoint.x.toFixed(3),
            y: localPoint.y.toFixed(3),
            z: localPoint.z.toFixed(3),
        });

        console.log('[3D Model] Normalized Point:', {
            x: normalized.x.toFixed(3),
            y: normalized.y.toFixed(3),
            z: normalized.z.toFixed(3),
        });

        console.log('[3D Model] Selected Region:', regionId);

        if (onRegionSelect) {
            onRegionSelect(regionId);
        }
    };

    return (
        <group
            ref={groupRef}
            dispose={null}
            scale={[0.4, 0.4, 0.4]}
            position={[0, -3.5, 0]}
        >
            <primitive object={scene} onPointerDown={handlePointerDown} />

            {clickPoint && (
                <mesh position={[clickPoint.x, clickPoint.y, clickPoint.z]}>
                    <sphereGeometry args={[0.08, 16, 16]} />
                    <meshStandardMaterial
                        color="#4ECDC4"
                        emissive="#4ECDC4"
                        emissiveIntensity={3}
                    />
                </mesh>
            )}
        </group>
    );
}

function Loader() {
    return (
        <mesh>
            <sphereGeometry args={[0.5, 32, 32]} />
            <meshBasicMaterial color="#5A7EA0" wireframe />
        </mesh>
    );
}

export default function HumanBodyModelWrapper({
    modelUrl = require('../../assets/human_body_draco.glb'),
    onSelectRegion,
}) {
    const [clickPoint, setClickPoint] = useState(null);
    const [resolvedUrl, setResolvedUrl] = useState(null);

    useEffect(() => {
        let isMounted = true;

        const loadAsset = async () => {
            try {
                console.log('[3D Model] modelUrl:', modelUrl);

                const asset = Asset.fromModule(modelUrl);
                await asset.downloadAsync();

                const finalUrl = asset.localUri || asset.uri;
                console.log('[3D Model] Resolved asset URL:', finalUrl);

                if (isMounted) {
                    setResolvedUrl(finalUrl);
                }
            } catch (error) {
                console.error('[3D Model] Asset load error:', error);
            }
        };

        loadAsset();

        return () => {
            isMounted = false;
        };
    }, [modelUrl]);

    if (!resolvedUrl) {
        return (
            <Canvas style={{ flex: 1 }} camera={{ position: [0, 0, 5], fov: 50 }}>
                <ambientLight intensity={0.8} />
                <directionalLight position={[10, 10, 10]} intensity={1.5} />
                <Loader />
            </Canvas>
        );
    }

    return (
        <Canvas style={{ flex: 1 }} camera={{ position: [0, 0, 5], fov: 50 }}>
            <ambientLight intensity={0.8} />
            <directionalLight position={[10, 10, 10]} intensity={1.5} />
            <directionalLight position={[-10, 5, -10]} intensity={0.5} />

            <Suspense fallback={<Loader />}>
                <Model
                    url={resolvedUrl}
                    onRegionSelect={onSelectRegion}
                    clickPoint={clickPoint}
                    setClickPoint={setClickPoint}
                />
            </Suspense>
        </Canvas>
    );
}