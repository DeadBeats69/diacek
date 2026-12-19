"""Dataset schema and domain validation helpers."""

import pandas as pd

from feature_config import BINARY_FEATURES, FEATURE_BOUNDS, FEATURES_FULL, TARGET


def validate_columns(df: pd.DataFrame) -> None:
    """Verify all required predictor columns and target column exist."""
    expected = set(FEATURES_FULL + [TARGET])
    missing = expected - set(df.columns)
    if missing:
        raise ValueError(f"Kolom dataset tidak lengkap: {sorted(missing)}")


def validate_clean_dataset(clean_df: pd.DataFrame) -> dict:
    """Validate binary domains, numeric bounds, and target values on cleaned data."""
    if clean_df.isna().any().any():
        raise ValueError("Dataset bersih masih mengandung missing value (NaN)")

    for col in BINARY_FEATURES + [TARGET]:
        unique_vals = set(clean_df[col].unique())
        if not unique_vals.issubset({0.0, 1.0, 0, 1}):
            raise ValueError(f"Nilai biner tidak valid pada kolom {col}: {sorted(unique_vals)}")

    out_of_bounds = {}
    for col, (min_val, max_val) in FEATURE_BOUNDS.items():
        col_min = float(clean_df[col].min())
        col_max = float(clean_df[col].max())
        if col_min < min_val or col_max > max_val:
            out_of_bounds[col] = {"observed_min": col_min, "observed_max": col_max, "expected": [min_val, max_val]}

    if out_of_bounds:
        raise ValueError(f"Nilai di luar domain ditemukan: {out_of_bounds}")

    return {
        "rows": int(len(clean_df)),
        "target_distribution": {
            "class_0": int((clean_df[TARGET] == 0).sum()),
            "class_1": int((clean_df[TARGET] == 1).sum()),
        },
        "binary_check_passed": True,
        "bounds_check_passed": True,
    }
