const vertices = `
attribute vec2 lugar;
varying vec2 uv;
void main() {
    uv = lugar * 0.5 + 0.5;
    gl_Position = vec4(lugar, 0.0, 1.0);
}`;

const pixeles = `
precision highp float;
varying vec2 uv;
uniform sampler2D foto;
uniform sampler2D mapa;
uniform vec2 mueve;
void main() {
    float cerca = texture2D(mapa, uv).r;
    for (int i = 0; i < 4; i++) {
        cerca = mix(cerca, texture2D(mapa, uv - mueve * (cerca - 0.55)).r, 0.7);
    }
    gl_FragColor = texture2D(foto, uv - mueve * (cerca - 0.55));
}`;

export type Relieve = {
    dibujar: (x: number, y: number) => void;
    soltar: () => void;
};

function compilar(
    gl: WebGLRenderingContext,
    tipo: number,
    codigo: string,
): WebGLShader | null {
    const shader = gl.createShader(tipo);

    if (!shader) {
        return null;
    }

    gl.shaderSource(shader, codigo);
    gl.compileShader(shader);

    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

function programa(gl: WebGLRenderingContext): WebGLProgram | null {
    const vertice = compilar(gl, gl.VERTEX_SHADER, vertices);
    const pixel = compilar(gl, gl.FRAGMENT_SHADER, pixeles);
    const listo = gl.createProgram();

    if (!vertice || !pixel || !listo) {
        return null;
    }

    gl.attachShader(listo, vertice);
    gl.attachShader(listo, pixel);
    gl.linkProgram(listo);

    return gl.getProgramParameter(listo, gl.LINK_STATUS) ? listo : null;
}

function textura(
    gl: WebGLRenderingContext,
    unidad: number,
    imagen: HTMLImageElement,
    reducida: boolean,
): void {
    gl.activeTexture(gl.TEXTURE0 + unidad);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagen);

    if (reducida) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(
            gl.TEXTURE_2D,
            gl.TEXTURE_MIN_FILTER,
            gl.LINEAR_MIPMAP_LINEAR,
        );
    }
}

export function crearRelieve(
    lienzo: HTMLCanvasElement,
    foto: HTMLImageElement,
    mapa: HTMLImageElement,
): Relieve | null {
    const moderno = lienzo.getContext('webgl2');
    const gl = (moderno ??
        lienzo.getContext('webgl')) as WebGLRenderingContext | null;
    const listo = gl && programa(gl);

    if (!gl || !listo) {
        return null;
    }

    gl.useProgram(listo);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 3, -1, -1, 3]),
        gl.STATIC_DRAW,
    );

    const lugar = gl.getAttribLocation(listo, 'lugar');
    gl.enableVertexAttribArray(lugar);
    gl.vertexAttribPointer(lugar, 2, gl.FLOAT, false, 0, 0);

    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    textura(gl, 0, foto, moderno !== null);
    textura(gl, 1, mapa, false);
    gl.uniform1i(gl.getUniformLocation(listo, 'foto'), 0);
    gl.uniform1i(gl.getUniformLocation(listo, 'mapa'), 1);

    const mueve = gl.getUniformLocation(listo, 'mueve');

    return {
        dibujar(x, y) {
            gl.viewport(0, 0, lienzo.width, lienzo.height);
            gl.uniform2f(
                mueve,
                x / lienzo.clientWidth,
                -y / lienzo.clientHeight,
            );
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        soltar() {
            gl.getExtension('WEBGL_lose_context')?.loseContext();
        },
    };
}
