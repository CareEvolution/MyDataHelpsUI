import React from 'react';
import Divider, { DividerProps } from './Divider';
import Layout from '../Layout';
import TextBlock from '../TextBlock';
import Card from '../Card';

export default {
    title: 'Presentational/Divider',
    component: Divider,
    parameters: { layout: 'fullscreen' }
};

const render = (args: DividerProps) => {
    return <Layout colorScheme="auto">
        <Card>
            <TextBlock>Content before divider</TextBlock>
            <Divider {...args} />
            <TextBlock>Content after divider</TextBlock>
        </Card>
    </Layout>;
};

export const Default = {
    render: render
};

export const CustomColor = {
    args: { color: { lightMode: "var(--mdhui-color-primary)", darkMode: "#FFFFFF" } },
    render: render
};

export const Inset = {
    args: { style: { margin: "0 16px" } },
    render: render
};
