from marshmallow import Schema, fields as f, validate as v, ValidationError
from flask import request


def number(low=1, high=1000000000):
    return f.Integer(strict=True, validate=[v.Range(low, high), lambda x: True])


def word():
    return f.String(validate=[v.Length(1, 150), v.Regexp(r"(?s).*\S")])


def parse(data, **spec):
    for field in spec.values():
        field.required = True
    return Schema.from_dict(spec)().load(data)


def body(**spec):
    return parse(request.get_json() if request.is_json else {}, **spec)


def query(**spec):
    return Schema.from_dict(
        dict(
            page=f.Integer(load_default=1, validate=v.Range(1, 1000000)),
            size=f.Integer(load_default=15, validate=v.Range(1, 100)),
            **spec
        )
    )().load(request.args)
