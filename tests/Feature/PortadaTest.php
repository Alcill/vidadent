<?php

test('la portada responde', function () {
    $this->get(route('home'))->assertOk();
});
