// Helpers for the extra NES event fields: estimated restoration time (etrTime)
// and the area tags in additionalProperties (county, council district, service area).
// Loaded without defer so page scripts can call NesEvent right away.
(function () {
    'use strict';

    // additionalProperties is [{ property, value }], where value is a string or an array.
    function prop(event, name) {
        var list = event && Array.isArray(event.additionalProperties) ? event.additionalProperties : [];
        for (var i = 0; i < list.length; i++) {
            if (list[i] && list[i].property === name) {
                var v = list[i].value;
                if (Array.isArray(v)) return v.filter(Boolean).join(', ');
                return v == null ? '' : String(v);
            }
        }
        return '';
    }

    function area(event) {
        return {
            county: prop(event, 'AREA_COUNTY'),
            district: prop(event, 'AREA_MUNICIPALITY'),
            service: prop(event, 'AREA_SERVICE')
        };
    }

    // Short label for cards and popups, e.g. "Madison, Davidson Co."
    function areaLabel(event) {
        var a = area(event);
        var parts = [];
        if (a.service) parts.push(a.service);
        if (a.county) parts.push(a.county + ' Co.');
        return parts.join(', ');
    }

    function formatSpan(ms) {
        var totalMin = Math.max(0, Math.round(ms / 60000));
        var h = Math.floor(totalMin / 60);
        var m = totalMin % 60;
        if (h >= 24) {
            var d = Math.floor(h / 24);
            return d + 'd ' + (h % 24) + 'h';
        }
        return h > 0 ? h + 'h ' + m + 'm' : m + 'm';
    }

    function formatClock(ts, now) {
        var date = new Date(ts);
        var sameDay = date.toDateString() === new Date(now).toDateString();
        var opts = sameDay
            ? { hour: 'numeric', minute: '2-digit', hour12: true }
            : { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true };
        return date.toLocaleString('en-US', opts);
    }

    // Returns null when NES gave no usable estimate.
    function etr(event, now) {
        now = now || Date.now();
        var t = event && Number(event.etrTime);
        if (!t || !Number.isFinite(t)) return null;
        if (event.startTime && t <= event.startTime) return null;
        var remaining = t - now;
        var overdue = remaining < 0;
        return {
            time: t,
            overdue: overdue,
            remainingMs: remaining,
            clock: formatClock(t, now),
            relative: overdue ? formatSpan(-remaining) + ' ago' : 'in ' + formatSpan(remaining),
            // e.g. "3:45 PM (in 2h 10m)" or "3:45 PM (passed 25m ago)"
            text: formatClock(t, now) + (overdue ? ' (passed ' + formatSpan(-remaining) + ' ago)' : ' (in ' + formatSpan(remaining) + ')')
        };
    }

    window.NesEvent = { prop: prop, area: area, areaLabel: areaLabel, etr: etr, formatSpan: formatSpan };
})();
