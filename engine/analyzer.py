
import ast
import json
import sys


class CodeLensAnalyzer(ast.NodeVisitor):

    def __init__(self):
        self.issues = []
        self.loop_depth = 0
        self.max_depth = 0
        self.functions = []

    def add_issue(self, node, severity, category,
                  message, complexity, suggestion):

        self.issues.append({
            "line": node.lineno,
            "severity": severity,
            "category": category,
            "message": message,
            "complexity": complexity,
            "suggestion": suggestion
        })

    def visit_loop(self, node):
        self.loop_depth += 1
        self.max_depth = max(self.max_depth, self.loop_depth)

        if self.loop_depth >= 2:
            self.add_issue(
                node,
                "high",
                "Nested Loop",
                f"Nested loop detected at depth {self.loop_depth}",
                f"Potential O(n^{self.loop_depth})",
                "Consider hashing, indexing or a more efficient algorithm."
            )

        self.generic_visit(node)
        self.loop_depth -= 1

    def visit_For(self, node):
        self.visit_loop(node)

    def visit_AsyncFor(self, node):
        self.visit_loop(node)

    def visit_While(self, node):
        self.visit_loop(node)

    def visit_Call(self, node):

        name = ""

        if isinstance(node.func, ast.Name):
            name = node.func.id

        elif isinstance(node.func, ast.Attribute):
            name = node.func.attr

        if self.loop_depth > 0:

            if name in ("sort", "sorted"):
                self.add_issue(
                    node,
                    "high",
                    "Repeated Sorting",
                    "Sorting operation inside a loop.",
                    "Potential O(n² log n)",
                    "Move sorting outside the loop if possible."
                )

            elif name in ("sum", "min", "max", "count", "index"):
                self.add_issue(
                    node,
                    "medium",
                    "Repeated Computation",
                    f"{name}() called inside a loop.",
                    "Potential O(n²)",
                    "Cache or precompute repeated operations."
                )

        if self.functions and name == self.functions[-1]:
            self.add_issue(
                node,
                "medium",
                "Recursion",
                "Potential direct recursive call detected.",
                "Requires further analysis",
                "Check base cases and repeated subproblems. Consider memoization."
            )

        self.generic_visit(node)

    def visit_Compare(self, node):

        if self.loop_depth > 0:
            for operator, operand in zip(node.ops, node.comparators):
                if isinstance(operator, (ast.In, ast.NotIn)):
                    if not isinstance(operand, (ast.Set, ast.Dict)):
                        self.add_issue(
                            node,
                            "medium",
                            "Membership Search",
                            "Membership check inside a loop.",
                            "Potential O(n²) for list searches",
                            "If appropriate, use a set for average O(1) lookup."
                        )

        self.generic_visit(node)

    def visit_FunctionDef(self, node):
        previous_depth = self.loop_depth
        self.loop_depth = 0
        self.functions.append(node.name)
        self.generic_visit(node)
        self.functions.pop()
        self.loop_depth = previous_depth

    visit_AsyncFunctionDef = visit_FunctionDef


def analyze_code(source):

    try:
        tree = ast.parse(source)
        analyzer = CodeLensAnalyzer()
        analyzer.visit(tree)

        high = sum(
            issue["severity"] == "high"
            for issue in analyzer.issues
        )

        medium = sum(
            issue["severity"] == "medium"
            for issue in analyzer.issues
        )

        score = max(0, 100 - high * 15 - medium * 7)

        return {
            "status": "success",
            "lines": len(source.splitlines()),
            "performance_score": score,
            "total_issues": len(analyzer.issues),
            "high_severity": high,
            "medium_severity": medium,
            "max_loop_depth": analyzer.max_depth,
            "issues": analyzer.issues
        }

    except SyntaxError as error:
        return {
            "status": "error",
            "message": str(error),
            "line": error.lineno
        }


if __name__ == "__main__":

    if len(sys.argv) > 1:
        with open(sys.argv[1], "r", encoding="utf-8") as file:
            source = file.read()
    else:
        source = sys.stdin.read()

    print(json.dumps(analyze_code(source), indent=2))
