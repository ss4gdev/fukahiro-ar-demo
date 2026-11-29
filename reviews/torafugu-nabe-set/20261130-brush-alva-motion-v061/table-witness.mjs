import {PhotographedPlane} from '../20261129-brush-alva-grain-hold-v060/grain-plane.mjs';
import {intersectTable} from '../20261121-brush-alva-blippar-v007/table.mjs';
import {sameTexture} from '../20261124-brush-alva-placement-v022/placement.mjs';
import {projectObservedPlane} from '../20261129-brush-alva-repeat-v056/early-plane.mjs';

// Keep the two original photographs of a measured surface. The previous
// camera map may never supply evidence after a tracking interruption.
export class TableWitness extends PhotographedPlane {
    clear() {
        super.clear();
        this.pair = null;
    }

    set(root, hit, refs, gray, k, camera, now) {
        super.set(root, hit, refs, gray, k, camera, now);
        const other = this.views[1];
        if (other && hit.referenceCount >= 2 && Math.min(...hit.parallaxPx) >= 15 &&
            root.eye.distance(other.eye) * k.fx / hit.depth >= 15) {
            this.pair = {root, other, time: now};
        }
    }

    beforeReady(current, gray, k, camera, vertical, now) {
        if (current && now - this.views[0]?.observed <= 2000 &&
            projectObservedPlane(current, camera, now, intersectTable) &&
            sameTexture(current, gray, k, camera)) {
            current.matched = this.lastMatch = now;
            return current;
        }
        // Once ordinary evidence expires, require *both* independent pictures
        // of the grain to agree in this new exposure. Never extend by timeout.
        const pair = this.pair;
        if (!pair || now - pair.time > 9000 || !vertical ||
            pair.root.up.dot(vertical) < .99) return null;
        for (const view of [pair.root, pair.other]) {
            const fresh = {...view, observed: now, matched: now};
            if (!projectObservedPlane(fresh, camera, now, intersectTable) ||
                !sameTexture(view, gray, k, camera)) return null;
        }
        this.lastMatch = now;
        this.visible = true;
        this.stats.preReadyPairMatches++;
        return {...pair.root, observed: now, matched: now};
    }
}
