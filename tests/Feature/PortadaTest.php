<?php

test('la portada responde', function () {
    $this->get(route('portada'))->assertOk();
});
