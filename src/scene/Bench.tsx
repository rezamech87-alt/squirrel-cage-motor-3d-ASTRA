import { useMemo } from "react";
import * as THREE from "three";
import { useUI } from "../store";
import { t } from "../i18n";
import { Spin, Tag } from "./bits";
import { H } from "./dims";
import { box, merge, ring, rod } from "./geo";
import { Geo } from "./mats";
/** Test bench beside the drive end: coupling, torque and speed sensor, load machine, common bed plate and sensors. */
export function Bench() {
  useUI((s) => s.lang); const bolts = useMemo(() => Array.from({ length: 6 }, (_, i) => (i * Math.PI) / 3), []);
  const hub = (z: number) => <Geo n="steelDark" f={() => merge([ring(0.2, 0.5, 0.14, z), ...bolts.map((a) => rod(0.045, 0.22, [Math.cos(a) * 0.38, Math.sin(a) * 0.38, z]))])} />;
  return (
    <group>
      <Geo n="rail" f={() => merge([box([3.9, 0.24, 6.4], [0, -H - 0.36, 4.9])])} />
      <Spin>{hub(3.05)}{hub(3.3)}<Geo n="shaft" f={() => rod(0.2, 1.9, [0, 0, 4.1])} />{hub(4.95)}{hub(5.2)}<Geo n="shaft" f={() => rod(0.21, 0.6, [0, 0, 5.4])} /></Spin>
      <Geo n="cover" f={() => merge([ring(0.24, 0.62, 0.9, 4.12), box([0.5, 0.35, 0.5], [0, 0.75, 4.12]), box([0.9, H - 0.4, 0.5], [0, -0.55 - (H - 0.4) / 2, 4.12])])} />
      <Geo n="steelDark" f={() => { const g = new THREE.CylinderGeometry(1.25, 1.25, 2.1, 48); g.rotateX(Math.PI / 2); g.translate(0, 0, 6.75); return merge([g, box([2.3, H - 0.4, 1.7], [0, -H + (H - 0.4) / 2 - 0.2, 6.75]), box([0.8, 0.5, 0.8], [0, 1.4, 6.75])]); }} />
      <Geo n="copper" f={() => merge([rod(0.07, 0.3, [0, 1.0, 1.95], "y"), rod(0.07, 0.3, [1.02, 0, 1.95], "x")])} />
      <Tag p={[0, 1.15, 4.12]} text={t("Torque and speed sensor", "Drehmoment- und Drehzahlsensor")} /><Tag p={[0, 1.75, 6.75]} text={t("Load machine", "Lastmaschine")} /><Tag p={[1.2, 0.1, 1.95]} text={t("Vibration sensors", "Schwingungssensoren")} /><Tag p={[0, 1.9, -0.4]} text={t("Motor under test", "Prüfling")} />
    </group>
  );
}
