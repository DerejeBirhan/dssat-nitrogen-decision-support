"""Optional GUI smoke test: python tests/gui_smoke.py from the project root."""
from streamlit.testing.v1 import AppTest
app = AppTest.from_file("app.py", default_timeout=45).run()
assert not app.exception
assert any(m.value == "T41" for m in app.metric)
for i in range(3):
    app.slider[i].set_value(100)
app.run()
assert not app.exception
assert any(m.value == "T73" for m in app.metric)
app.multiselect[0].set_value([4,11,18]).run()
assert not app.exception
assert any(m.label == "Management scenarios" and m.value == "3" for m in app.metric)
print("GUI smoke checks passed")
