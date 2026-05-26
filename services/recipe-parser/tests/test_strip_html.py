from app.llm_extraction import strip_html


def test_removes_script_tags():
    html = "<p>Hello</p><script>alert('xss')</script><p>World</p>"
    assert "alert" not in strip_html(html)
    assert "Hello" in strip_html(html)
    assert "World" in strip_html(html)


def test_preserves_json_ld():
    html = '<script type="application/ld+json">{"@type": "Recipe"}</script><p>Content</p>'
    result = strip_html(html)
    assert '{"@type": "Recipe"}' in result
    assert "Content" in result


def test_removes_nav_and_footer():
    html = "<nav>Menu items</nav><main><p>Recipe here</p></main><footer>Copyright</footer>"
    result = strip_html(html)
    assert "Menu items" not in result
    assert "Copyright" not in result
    assert "Recipe here" in result


def test_removes_style_tags():
    html = "<style>.red { color: red }</style><p>Visible</p>"
    result = strip_html(html)
    assert "color: red" not in result
    assert "Visible" in result


def test_keeps_img_src_and_alt():
    html = '<img src="photo.jpg" alt="Dish" class="hero" width="400">'
    result = strip_html(html)
    assert 'src="photo.jpg"' in result
    assert 'alt="Dish"' in result
    assert "class" not in result
    assert "width" not in result


def test_keeps_meta_attributes():
    html = '<meta property="og:image" content="https://example.com/img.jpg" data-x="y">'
    result = strip_html(html)
    assert 'property="og:image"' in result
    assert 'content="https://example.com/img.jpg"' in result
    assert "data-x" not in result


def test_collapses_whitespace():
    html = "<p>  lots   of    spaces  </p>"
    result = strip_html(html)
    assert "  " not in result


def test_removes_empty_tags():
    html = "<div><p></p><span></span><h2>Title</h2></div>"
    result = strip_html(html)
    assert "<p></p>" not in result
    assert "Title" in result


def test_truncates_to_50000_chars():
    html = "<p>" + "x" * 60000 + "</p>"
    assert len(strip_html(html)) <= 50000


def test_removes_form_elements():
    html = "<form><input><button>Submit</button></form><p>Recipe</p>"
    result = strip_html(html)
    assert "Submit" not in result
    assert "Recipe" in result


def test_strips_leaf_tags_but_keeps_content():
    html = "<p>Click <a href='/link'>here</a> for more</p>"
    result = strip_html(html)
    assert "<a" not in result
    assert "here" in result
    assert "Click" in result
