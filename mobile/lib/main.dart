import 'theme.dart';
import 'package:flutter/material.dart';
import 'screens/feed.dart';

void main() => runApp(MaterialApp(
      title: 'Bright Ideas',
      debugShowCheckedModeBanner: false,
      theme: appTheme,
      home: const Feed(),
    ));
