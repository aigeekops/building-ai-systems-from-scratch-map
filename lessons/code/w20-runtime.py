"""第 20–21 周，带结构化 Trace 的离线工具调用循环。"""

from dataclasses import dataclass


DOCS = {"D1": "退款需要订单号。", "D2": "发票抬头在订单页填写。"}


@dataclass
class Tool:
    fields: dict
    function: object


class Registry:
    def __init__(self):
        self.tools = {}

    def register(self, name, fields, function):
        if name in self.tools:
            raise ValueError("工具名已注册")
        self.tools[name] = Tool(fields, function)

    def call(self, name, args, allowed):
        if name not in allowed or name not in self.tools:
            raise PermissionError("当前角色不能使用这个工具")
        tool = self.tools[name]
        if not isinstance(args, dict) or args.keys() != tool.fields.keys():
            raise ValueError("工具参数字段不匹配")
        if any(type(args[key]) is not expected for key, expected in tool.fields.items()):
            raise ValueError("工具参数类型不匹配")
        return tool.function(**args)


def get_registry():
    registry = Registry()
    registry.register("lookup", {"doc_id": str}, lambda doc_id: DOCS.get(doc_id, "资料缺失"))
    return registry


def run_agent(actions, *, registry=None, allowed=("lookup",), call_budget=4,
              token_budget=16, recover_validation=True):
    registry = get_registry() if registry is None else registry
    trace = []
    calls, tokens = 0, 0

    def result(status, answer=None):
        return {"status": status, "answer": answer, "model_calls": calls, "fixture_tokens": tokens, "trace": trace}

    for step, action in enumerate(actions, 1):
        proposed_tokens = action.get("tokens", 4)
        if calls >= call_budget or tokens + proposed_tokens > token_budget:
            trace.append({"step": step, "event": "budget_exceeded"})
            return result("budget")
        calls += 1
        tokens += proposed_tokens
        trace.append({"step": step, "event": "model_proposal", "fixture_tokens": proposed_tokens})
        if "answer" in action:
            trace.append({"step": step, "event": "completed"})
            return result("finished", action["answer"])
        name = action["tool"]
        try:
            observation = registry.call(name, action.get("args"), allowed)
        except PermissionError:
            trace.append({"step": step, "event": "tool_denied", "tool": name})
            return result("blocked")
        except ValueError:
            trace.append({"step": step, "event": "invalid_arguments", "tool": name})
            if not recover_validation:
                return result("invalid")
        else:
            trace.append({"step": step, "event": "observation", "tool": name, "value": observation})
    return result("unfinished")


LOOKUP = {"tool": "lookup", "args": {"doc_id": "D1"}}
CORRECT = {"answer": "退款需要订单号。"}
BAD_ARGS = {"tool": "lookup", "args": {"id": "D1"}}
CASESET = (
    ("lookup", [LOOKUP, CORRECT], "finished"),
    ("repair_arguments", [BAD_ARGS, LOOKUP, CORRECT], "finished"),
    ("denied_tool", [{"tool": "modify", "args": {}}], "blocked"),
    ("budget", [LOOKUP, {"answer": "长回答", "tokens": 30}], "budget"),
    ("no_evidence", [{"answer": "资料不足。"}], "finished"),
)


def regression(recover_validation=True):
    return {
        name: {"expected": expected, "passed": (run := run_agent(
            actions, recover_validation=recover_validation
        ))["status"] == expected, **run}
        for name, actions, expected in CASESET
    }


def run(week):
    if week == 20:
        return {"model": "固定脚本", "fixture_cost_per_token": 0, "cases": regression()}
    return {"allowed_roles": {"reader": ["lookup"], "guest": []},
            "reader": run_agent([LOOKUP, CORRECT]), "guest": run_agent([LOOKUP], allowed=()),
            "invalid_then_correct": run_agent([BAD_ARGS, LOOKUP, CORRECT]),
            "over_budget": run_agent([LOOKUP, CORRECT], token_budget=4)}
