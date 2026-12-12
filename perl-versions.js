const semver = require('semver');

const available_versions = {
    'perl':  [
        '5.8',
        '5.10', '5.12', '5.14', '5.16', '5.18',
        '5.20', '5.22', '5.24', '5.26', '5.28',
        '5.30', '5.32', '5.34', '5.36', '5.38',
        '5.40', '5.42', '5.44',
        'devel',
    ],
    'perl-buster': [
        '5.8',
        '5.10', '5.12', '5.14', '5.16', '5.18',
        '5.20', '5.22', '5.24', '5.26', '5.28',
        '5.30', '5.32', '5.34', '5.36', '5.38',
        '5.40',
    ],
    'perl-bullseye': [
        '5.30', '5.32', '5.34', '5.36', '5.38',
        '5.40', '5.42', '5.44',
    ],
    'perl-bookworm': [
        '5.36', '5.38',
        '5.40', '5.42', '5.44',
    ],
    'perl-tester':  [
        '5.8',
        '5.10', '5.12', '5.14', '5.16', '5.18',
        '5.20', '5.22', '5.24', '5.26', '5.28',
        '5.30', '5.32', '5.34', '5.36', '5.38',
        '5.40', '5.42', '5.44',
        'devel',
    ],
    'perl-trixie': [
        '5.38',
        '5.40', '5.42', '5.44',
    ],
    'macos':  [
        '5.8',
        '5.10', '5.12', '5.14', '5.16', '5.18',
        '5.20', '5.22', '5.24', '5.26', '5.28',
        '5.30', '5.32', '5.34', '5.36', '5.38',
        '5.40', '5.42', '5.44',
        'devel',
    ],
    'windows-strawberry': [
        '5.14', '5.16', '5.18',
        '5.20', '5.22', '5.24', '5.26', '5.28',
        '5.30', '5.32', '5.34', '5.36', '5.38',
        '5.40', '5.42',
    ],
};

// Always reflects the 'perl' target's list — this is what "latest" resolves to
// via decode_version (). Only target 'perl' is guaranteed to contain this
// version in its output; other targets may not have it yet.
function latest_stable_version () {
    const stable = available_versions['perl'].filter ((v) => v !== 'devel');
    return stable[stable.length - 1];
}

function decode_version(input) {
    if (input === 'latest') {
        return semver.coerce(latest_stable_version());
    }
    const version = semver.coerce(input);
    if (!version) {
        return null;
    }
    // Normalize to major.minor.0 — available versions are major.minor only,
    // so "5.8.1" should match the "5.8" series (resolves #8)
    return semver.coerce(`${version.major}.${version.minor}`);
}

function perl_versions({
    since_perl,
    until_perl,
    with_devel,
    target = 'perl-tester'
} = {}) {
    const versions = available_versions[target];
    if (!versions) {
        throw new Error(`Unknown target: '${target}'. Available targets: ${Object.keys(available_versions).join(', ')}`);
    }

    return versions.filter((item) => {
        if (item === 'devel') {
            return !!with_devel;
        }
        const version = semver.coerce(item);
        if (since_perl && semver.lt(version, since_perl)) {
            return false;
        }
        if (until_perl && semver.gt(version, until_perl)) {
            return false;
        }
        return true;
    });
}

function resolve_single_out (versions, single_out_input) {
    if (!single_out_input) {
        return { single_out: null, versions };
    }

    const non_devel = versions.filter ((v) => v !== 'devel');
    let single_out;

    switch (single_out_input) {
        case 'oldest':
            single_out = non_devel.shift () || null;
            break;
        case 'newest':
            single_out = non_devel.pop () || null;
            break;
        case 'latest':
            // Unlike 'newest', this is the latest Perl (target-agnostic,
            // scoped to the 'perl' target's own list), not the newest entry
            // of whatever (possibly since/until-filtered) list was passed in
            // — it may not even be present in `versions`, same as an exact
            // version input below.
            single_out = latest_stable_version ();
            break;
        case 'devel':
            single_out = versions.includes ('devel') ? 'devel' : null;
            break;
        default: {
            const decoded = decode_version (single_out_input);
            single_out = decoded ? `${decoded.major}.${decoded.minor}` : null;
            break;
        }
    }

    if (!single_out) {
        return { single_out: null, versions };
    }

    return {
        single_out,
        versions: versions.filter ((v) => v !== single_out)
    };
}

function available_targets() {
    return Object.keys(available_versions);
}

module.exports = {
    perl_versions,
    decode_version,
    latest_stable_version,
    resolve_single_out,
    available_targets
};
