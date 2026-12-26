
import json
import time
import statistics
from collections import Counter
from functools import lru_cache


# ORIGINAL FUNCTIONS

def original_duplicates(numbers):
    duplicates = []

    for i in range(len(numbers)):
        for j in range(i + 1, len(numbers)):
            if numbers[i] == numbers[j]:
                if numbers[i] not in duplicates:
                    duplicates.append(numbers[i])

    return duplicates


def original_fibonacci(n):
    if n <= 1:
        return n

    return original_fibonacci(n - 1) + original_fibonacci(n - 2)


# OPTIMIZED FUNCTIONS

def optimized_duplicates(numbers):
    counts = Counter(numbers)
    added = set()
    duplicates = []

    for number in numbers:
        if counts[number] > 1 and number not in added:
            duplicates.append(number)
            added.add(number)

    return duplicates


def optimized_fibonacci(n):

    @lru_cache(maxsize=None)
    def fib(value):
        if value <= 1:
            return value

        return fib(value - 1) + fib(value - 2)

    return fib(n)


# CORRECTNESS VALIDATION

def validate(original, optimized, test_cases):
    results = []

    for args in test_cases:
        try:
            expected = original(*args)
            actual = optimized(*args)

            results.append({
                "input": str(args),
                "expected": expected,
                "actual": actual,
                "passed": expected == actual
            })

        except Exception as error:
            results.append({
                "input": str(args),
                "passed": False,
                "error": str(error)
            })

    return results


# EXECUTION TIME MEASUREMENT

def measure(function, args, repetitions=5):
    timings = []

    # Warm-up
    function(*args)

    for _ in range(repetitions):
        start = time.perf_counter_ns()

        function(*args)

        end = time.perf_counter_ns()

        timings.append((end - start) / 1_000_000)

    return statistics.median(timings)


# BENCHMARK ENGINE

def benchmark(name, original, optimized,
              test_cases, benchmark_args):

    validation = validate(
        original,
        optimized,
        test_cases
    )

    passed = sum(
        1 for result in validation
        if result["passed"]
    )

    all_passed = passed == len(validation)

    result = {
        "name": name,
        "tests_passed": passed,
        "total_tests": len(validation),
        "correctness": all_passed,
        "validation": validation
    }

    # Verify the benchmark input too
    benchmark_matches = (
        original(*benchmark_args)
        == optimized(*benchmark_args)
    )

    result["benchmark_input_matches"] = benchmark_matches

    if not all_passed or not benchmark_matches:
        result["status"] = "validation_failed"
        return result

    original_time = measure(
        original,
        benchmark_args
    )

    optimized_time = measure(
        optimized,
        benchmark_args
    )

    speedup = (
        original_time / optimized_time
        if optimized_time > 0 else None
    )

    reduction = (
        (1 - optimized_time / original_time) * 100
        if original_time > 0 else None
    )

    result.update({
        "status": "success",
        "original_ms": round(original_time, 6),
        "optimized_ms": round(optimized_time, 6),
        "speedup": round(speedup, 2)
        if speedup is not None else None,
        "runtime_reduction_percent": round(reduction, 2)
        if reduction is not None else None
    })

    return result


# RUN BENCHMARKS

def run_benchmarks():

    duplicate_tests = [
        ([],),
        ([1],),
        ([1, 2, 3],),
        ([1, 1, 1],),
        ([1, 2, 2, 1],),
        ([3, 1, 3, 2, 1, 2],),
        ([-1, -2, -1, -2],)
    ]

    fibonacci_tests = [
        (0,),
        (1,),
        (2,),
        (5,),
        (10,),
        (15,),
        (20,)
    ]

    large_dataset = [
        i % 500 for i in range(3000)
    ]

    results = [
        benchmark(
            "Duplicate Detection",
            original_duplicates,
            optimized_duplicates,
            duplicate_tests,
            (large_dataset,)
        ),

        benchmark(
            "Fibonacci",
            original_fibonacci,
            optimized_fibonacci,
            fibonacci_tests,
            (30,)
        )
    ]

    return {
        "status": "success"
        if all(r["status"] == "success" for r in results)
        else "validation_failed",
        "engine": "CodeLens AI Benchmark Engine",
        "method": "Median of 5 runs after warm-up",
        "mode": "Controlled demo benchmark",
        "benchmarks": results
    }


if __name__ == "__main__":
    try:
        print(json.dumps(run_benchmarks(), indent=4))

    except Exception as error:
        print(json.dumps({
            "status": "error",
            "message": str(error)
        }))
